# PASTE OVER: backend\app\utils\sql_validator.py
"""SQL validation helpers for safe enterprise SQL generation."""
from __future__ import annotations

import json
import re
from typing import Dict, Iterable, List, Optional, Sequence, Tuple

import sqlparse

from app.utils.sql_mode_contract import SQLValidationReport

try:  # pragma: no cover - optional dependency
    import sqlglot
    from sqlglot import exp
except Exception:  # pragma: no cover - fallback if dependency is unavailable
    sqlglot = None
    exp = None


class SQLValidator:
    """Validates SQL queries to ensure they are safe, read-only SELECT statements."""

    FORBIDDEN_KEYWORDS = [
        "INSERT",
        "UPDATE",
        "DELETE",
        "DROP",
        "CREATE",
        "ALTER",
        "TRUNCATE",
        "REPLACE",
        "MERGE",
        "GRANT",
        "REVOKE",
        "EXEC",
        "EXECUTE",
        "CALL",
        "COMMIT",
        "ROLLBACK",
        "BEGIN",
        "VACUUM",
        "PRAGMA",
        "ATTACH",
        "DETACH",
        "SAVEPOINT",
    ]

    # NOTE: comment stripping (`--...` and `/* ... */`) happens in
    # _normalize_sql() BEFORE these patterns are ever checked, so a pattern
    # that looks for raw comment syntax here would never match -- the
    # previous version of this file had exactly that dead pattern. Comment
    # smuggling is instead neutralized by stripping comments up front, so
    # DANGEROUS_PATTERNS only needs to cover things that survive
    # normalization (statement stacking, file/OS-level SQL extensions).
    #
    # The pg_*/lo_*/dblink/COPY...PROGRAM entries below are not classic SQL
    # injection — they're valid, syntactically-legal SELECT-compatible
    # function calls that a plain SELECT-only allowlist doesn't stop, but
    # they let a fully "read-only" query read arbitrary server files
    # (pg_read_file, lo_export), or execute OS commands (COPY ... TO/FROM
    # PROGRAM), or reach other databases/hosts (dblink*). Blocking them
    # here is what actually keeps "SELECT-only" meaning read-only-and-safe
    # rather than just read-only-in-name.
    DANGEROUS_PATTERNS = [
        r";\s*\w+",
        r"INTO\s+OUTFILE",
        r"INTO\s+DUMPFILE",
        r"LOAD\s+DATA",
        r"LOAD_FILE\s*\(",
        r"xp_",
        r"sp_",
        r"COPY\s+.*\s+(TO|FROM)\s+PROGRAM",
        r"\bpg_read_file\s*\(",
        r"\bpg_read_binary_file\s*\(",
        r"\bpg_ls_dir\s*\(",
        r"\bpg_stat_file\s*\(",
        r"\blo_import\s*\(",
        r"\blo_export\s*\(",
        r"\bdblink\w*\s*\(",
        r"\badminpack\.",
    ]

    @staticmethod
    def _normalize_sql(sql: str) -> str:
        """Strip `--` and /* */ comments, but never inside a quoted string
        literal. The previous version stripped comment syntax with global
        regexes that had no notion of quoting, so a value that legitimately
        contains `--` or `/*` inside a string (e.g. `WHERE code = 'A/B --
        spare'`) got silently truncated mid-statement -- turning SQL that
        was validated into something with different, unvalidated semantics
        by the time it reached the DB. Walking the string once, quote-aware,
        is the same technique real SQL lexers use and closes that gap."""
        sql = (sql or "").strip()
        out = []
        i = 0
        n = len(sql)
        in_single = False
        in_double = False
        while i < n:
            ch = sql[i]
            nxt = sql[i + 1] if i + 1 < n else ""

            if in_single:
                out.append(ch)
                if ch == "'" and nxt == "'":  # escaped '' inside a string
                    out.append(nxt)
                    i += 2
                    continue
                if ch == "'":
                    in_single = False
                i += 1
                continue

            if in_double:
                out.append(ch)
                if ch == '"' and nxt == '"':
                    out.append(nxt)
                    i += 2
                    continue
                if ch == '"':
                    in_double = False
                i += 1
                continue

            if ch == "'":
                in_single = True
                out.append(ch)
                i += 1
                continue
            if ch == '"':
                in_double = True
                out.append(ch)
                i += 1
                continue

            if ch == "-" and nxt == "-":
                # line comment — skip to (not past) the newline so the
                # newline itself still separates tokens correctly
                j = sql.find("\n", i)
                i = j if j != -1 else n
                continue
            if ch == "/" and nxt == "*":
                j = sql.find("*/", i + 2)
                i = j + 2 if j != -1 else n
                continue

            out.append(ch)
            i += 1

        return "".join(out).strip()

    @staticmethod
    def _is_select_statement(statement) -> bool:
        if not statement:
            return False
        first_token = statement.token_first(skip_ws=True)
        if not first_token:
            return False
        token_value = str(first_token.value).upper().strip()
        return token_value.startswith("SELECT") or token_value.startswith("WITH")

    @staticmethod
    def _extract_cte_names(expression) -> set:
        """Names introduced by WITH ... AS (...) clauses (e.g. `dept_base`,
        `rev`, `top_product`). These are query-local result sets, not real
        tables, and must never be checked against the table allowlist or
        flagged as "not in allowlist" — the backend allowlist only ever
        refers to actual DB tables, and it stays that way. CTE names are an
        LLM/query-plan-only construct; nothing here touches how tables_used
        is reported back to the frontend."""
        if not expression or not exp:
            return set()
        names = set()
        for cte in expression.find_all(exp.CTE):
            alias = cte.alias
            if alias:
                names.add(alias.lower())
        return names

    @staticmethod
    def _extract_sqlglot_tables(expression) -> List[str]:
        if not expression or not exp:
            return []
        cte_names = SQLValidator._extract_cte_names(expression)
        tables: List[str] = []
        for table in expression.find_all(exp.Table):
            table_name = table.name or table.sql(dialect="postgres").strip()
            if not table_name or table_name in tables:
                continue
            if table_name.lower() in cte_names:
                # references to a CTE (e.g. `FROM rev` where `rev` is a WITH
                # clause above) look like table refs to sqlglot but aren't
                # real tables — skip so they never hit the allowlist check.
                continue
            tables.append(table_name)
        return tables

    @staticmethod
    def _extract_sqlglot_columns(expression) -> List[str]:
        if not expression or not exp:
            return []
        columns: List[str] = []
        for column in expression.find_all(exp.Column):
            column_name = column.sql(dialect="postgres").strip()
            if column_name and column_name not in columns:
                columns.append(column_name)
        return columns

    @staticmethod
    def _extract_output_aliases(expression) -> List[str]:
        """Column-like names that are actually SELECT-list aliases, not real
        columns — e.g. `SUM(amount) AS revenue ... ORDER BY revenue`. These
        must never be flagged as unknown columns even though sqlglot's
        Column-node walk picks up the `revenue` reference in ORDER BY."""
        if not expression or not exp:
            return []
        aliases: List[str] = []
        for alias in expression.find_all(exp.Alias):
            name = alias.alias
            if name:
                aliases.append(name.lower())
        return aliases

    @staticmethod
    def _estimated_complexity(join_count: int, subquery_depth: int, table_count: int, column_count: int) -> int:
        return join_count * 2 + subquery_depth * 3 + table_count + max(0, column_count // 5)

    @staticmethod
    def _normalize_allowlist(values: Optional[Sequence[str] | str]) -> List[str]:
        if values is None:
            return []
        if isinstance(values, str):
            stripped = values.strip()
            if stripped.startswith("["):
                try:
                    parsed = json.loads(stripped)
                    if isinstance(parsed, list):
                        return [str(item).strip().lower() for item in parsed if str(item).strip()]
                except Exception:
                    pass
            raw_items = re.split(r"[\n,;|]+", values)
            return [item.strip().strip('"[]').lower() for item in raw_items if item.strip().strip('"[]')]
        return [str(item).strip().lower() for item in values if str(item).strip()]

    @staticmethod
    def _normalize_column_index(
        allowed_columns: Optional[Sequence[str] | str | dict],
    ) -> Tuple[List[str], dict]:
        """
        Accepts either the legacy flat list/string form, or a
        {table_name: [col, ...]} dict (what schema_introspection's
        column_index gives you). Returns (flat_lowercased_list, per_table_dict).
        """
        if isinstance(allowed_columns, dict):
            per_table = {t.lower(): {c.lower() for c in cols} for t, cols in allowed_columns.items()}
            flat = sorted({c for cols in per_table.values() for c in cols})
            return flat, per_table
        return SQLValidator._normalize_allowlist(allowed_columns), {}

    @staticmethod
    def _extract_sqlparse_tables(statement) -> List[str]:
        """Fallback table extraction for when sqlglot isn't available. Used
        so the allowlist check below is never silently skipped."""
        from sqlparse.sql import IdentifierList, Identifier
        from sqlparse.tokens import Keyword

        tables: List[str] = []
        from_seen = False
        for token in statement.tokens:
            if token.ttype is Keyword and token.value.upper() in (
                "FROM", "JOIN", "INNER JOIN", "LEFT JOIN", "RIGHT JOIN", "FULL JOIN"
            ):
                from_seen = True
                continue
            if from_seen:
                if isinstance(token, IdentifierList):
                    for identifier in token.get_identifiers():
                        name = identifier.get_real_name()
                        if name:
                            tables.append(name)
                elif isinstance(token, Identifier):
                    name = token.get_real_name()
                    if name:
                        tables.append(name)
                    from_seen = False
                elif token.ttype is Keyword:
                    from_seen = False
        return tables

    @staticmethod
    def analyze(
        sql: str,
        allowed_tables: Optional[Sequence[str] | str] = None,
        allowed_columns: Optional[Sequence[str] | str | dict] = None,
        restricted_columns: Optional[dict] = None,      # admin-defined column allowlist, HARD fail
        prohibited_items: Optional[List[str]] = None,    # admin-defined blocklist, HARD fail
        max_rows: int = 1000,
        max_joins: int = 20,
        max_subquery_depth: int = 5,
    ) -> SQLValidationReport:
        """Validate SQL and return a structured report.

        max_joins/max_subquery_depth defaults raised from 8/3 to 20/5 —
        the old defaults rejected legitimate enterprise queries (8-15 table
        joins, multi-level CTEs) as soon as they hit the ceiling. These are
        still sanity caps against genuinely runaway/cartesian queries, not
        a hard limit on supported query complexity.
        """
        report = SQLValidationReport()

        if not sql or not sql.strip():
            report.is_valid = False
            report.errors.append("Empty SQL query")
            return report

        sql = sql.strip()
        if len(sql) > 8000:
            report.is_valid = False
            report.errors.append("Query too long")
            return report

        sql_clean = SQLValidator._normalize_sql(sql)

        for pattern in SQLValidator.DANGEROUS_PATTERNS:
            if re.search(pattern, sql_clean, re.IGNORECASE):
                report.is_valid = False
                report.errors.append(f"Dangerous pattern detected: {pattern}")
                return report

        if prohibited_items:
            prohibited_lower = [p.strip().lower() for p in prohibited_items if p and p.strip()]
            sql_lower = sql_clean.lower()
            if any(p in sql_lower for p in prohibited_lower if p):
                report.is_valid = False
                report.errors.append("Query blocked by prohibited-content rule.")
                # deliberately vague — don't echo back which term matched
                return report

        sql_upper = sql_clean.upper()
        for keyword in SQLValidator.FORBIDDEN_KEYWORDS:
            if re.search(r"\b" + keyword + r"\b", sql_upper):
                report.is_valid = False
                report.errors.append(f"Forbidden keyword: {keyword}")
                return report

        if sql_clean.count(";") > 1:
            report.is_valid = False
            report.errors.append("Multiple statements not allowed")
            return report

        report.limit_present = bool(re.search(r"\bLIMIT\b", sql_clean, re.IGNORECASE))

        if sqlglot is not None:
            try:
                expressions = sqlglot.parse(sql_clean, read="postgres")
                if not expressions:
                    report.is_valid = False
                    report.errors.append("Invalid SQL syntax")
                    return report
                if len(expressions) > 1:
                    report.is_valid = False
                    report.errors.append("Multiple SQL statements are not allowed")
                    return report

                expression = expressions[0]
                if not isinstance(expression, (exp.Select, exp.With)) and not expression.find(exp.Select):
                    report.is_valid = False
                    report.errors.append("Only SELECT and WITH queries are allowed")
                    return report

                tables = SQLValidator._extract_sqlglot_tables(expression)
                columns = SQLValidator._extract_sqlglot_columns(expression)
                report.tables_used = tables
                report.columns_used = columns
                join_count = len(list(expression.find_all(exp.Join))) if exp else 0
                subquery_depth = len(list(expression.find_all(exp.Subquery))) if exp else 0
                report.join_count = join_count
                report.subquery_depth = subquery_depth
                report.estimated_complexity = SQLValidator._estimated_complexity(join_count, subquery_depth, len(tables), len(columns))

                if join_count > max_joins:
                    report.warnings.append(f"High join count: {join_count}")
                if subquery_depth > max_subquery_depth:
                    report.warnings.append(f"High subquery depth: {subquery_depth}")

                # STRICT — every table used must be in the allowlist, whether
                # the query touches 1 table or 10. No special-casing by count.
                #
                # FAIL-CLOSED: allowed_tables=None means "no allowlist was
                # ever configured" -> no restriction, by design (e.g. SQL-only
                # clients with no assigned database). But if the caller DID
                # pass something (a list, even if it normalizes to empty --
                # e.g. an admin-configured allowlist that didn't match any
                # real table name) that is a permission boundary being
                # asserted, and it must block every table, not silently
                # no-op. The old `if normalized_tables:` check treated an
                # empty allowlist exactly like "no allowlist," which is what
                # let queries through against tables outside the configured
                # list whenever introspection/config produced an empty list.
                if allowed_tables is not None:
                    normalized_tables = SQLValidator._normalize_allowlist(allowed_tables)
                    invalid_tables = (
                        list(tables)
                        if not normalized_tables
                        else [table for table in tables if table.lower() not in normalized_tables]
                    )
                    if invalid_tables:
                        report.is_valid = False
                        report.errors.append(f"Tables not in allowlist: {', '.join(invalid_tables)}")
                        return report

                output_aliases = set(SQLValidator._extract_output_aliases(expression))

                # LAYER 7 (validator) — real column-existence check (schema
                # truth, not a permission boundary). allowed_columns may be a
                # flat list (legacy) or a {table: [cols]} dict from
                # schema_introspection's column_index (preferred — lets us
                # qualify table.column references precisely).
                flat_columns, per_table_columns = SQLValidator._normalize_column_index(allowed_columns)
                if flat_columns or per_table_columns:
                    unknown_columns = []
                    for column in columns:
                        column_lower = column.lower().strip('"')
                        if "." in column_lower:
                            tbl, _, col = column_lower.rpartition(".")
                            tbl = tbl.strip('"')
                            col = col.strip('"')
                        else:
                            tbl, col = None, column_lower

                        if col in output_aliases or col == "*":
                            continue

                        if tbl and per_table_columns:
                            # only check tables we actually have column data for —
                            # unknown aliases (e.g. subquery aliases) get a pass
                            real_cols = per_table_columns.get(tbl)
                            if real_cols is not None and col not in real_cols:
                                unknown_columns.append(column)
                            continue

                        if flat_columns and col not in flat_columns:
                            unknown_columns.append(column)

                    if unknown_columns:
                        report.is_valid = False
                        report.errors.append(
                            f"Columns not in allowlist: {', '.join(unknown_columns)}"
                        )
                        return report

                # NEW — admin-restricted columns, HARD fail. This is a
                # permission boundary (like allowed_tables), not a
                # correctness hint, so unlike the block above a
                # false positive here should still block the query.
                if restricted_columns:
                    _, restricted_per_table = SQLValidator._normalize_column_index(restricted_columns)
                    disallowed = []
                    for column in columns:
                        column_lower = column.lower().strip('"')
                        if "." in column_lower:
                            tbl, _, col = column_lower.rpartition(".")
                            tbl, col = tbl.strip('"'), col.strip('"')
                        else:
                            tbl, col = None, column_lower
                        if col in output_aliases or col == "*":
                            continue
                        allowed_set = restricted_per_table.get(tbl) if tbl else None
                        if allowed_set is not None and col not in allowed_set:
                            disallowed.append(column)
                    if disallowed:
                        report.is_valid = False
                        report.errors.append(f"Columns not permitted: {', '.join(disallowed)}")
                        return report

                if not report.limit_present:
                    report.warnings.append(f"Missing LIMIT; expected cap of {max_rows} rows")

                return report
            except Exception as exc:
                report.is_valid = False
                report.errors.append(f"SQL parsing error: {exc}")
                return report

        # --- sqlparse fallback (sqlglot unavailable) --------------------------
        # Previously this branch returned is_valid=True without ever checking
        # allowed_tables — that's the root cause of inconsistent single- vs
        # multi-table denial. Now it enforces the same allowlist rule as the
        # sqlglot branch above.
        try:
            parsed = sqlparse.parse(sql_clean)
            if not parsed:
                report.is_valid = False
                report.errors.append("Invalid SQL syntax")
                return report

            if len(parsed) > 1:
                report.is_valid = False
                report.errors.append("Multiple statements not allowed")
                return report

            statement = parsed[0]
            if not SQLValidator._is_select_statement(statement):
                report.is_valid = False
                report.errors.append("Only SELECT and WITH queries are allowed")
                return report

            tables = SQLValidator._extract_sqlparse_tables(statement)
            report.tables_used = tables
            # FAIL-CLOSED — see matching comment in the sqlglot branch above.
            if allowed_tables is not None:
                normalized_tables = SQLValidator._normalize_allowlist(allowed_tables)
                invalid_tables = (
                    list(tables)
                    if not normalized_tables
                    else [t for t in tables if t.lower() not in normalized_tables]
                )
                if invalid_tables:
                    report.is_valid = False
                    report.errors.append(f"Tables not in allowlist: {', '.join(invalid_tables)}")
                    return report

            if not report.limit_present:
                report.warnings.append(f"Missing LIMIT; expected cap of {max_rows} rows")

            return report
        except Exception as exc:
            report.is_valid = False
            report.errors.append(f"SQL parsing error: {exc}")
            return report

    @staticmethod
    def validate(
        sql: str,
        allowed_tables: Optional[Sequence[str] | str] = None,
        allowed_columns: Optional[Sequence[str] | str | dict] = None,
        max_rows: int = 1000,
    ) -> Tuple[bool, Optional[str]]:
        """Validate a SQL query and return a legacy tuple response."""
        report = SQLValidator.analyze(
            sql,
            allowed_tables=allowed_tables,
            allowed_columns=allowed_columns,
            max_rows=max_rows,
        )
        if report.is_valid:
            return True, None
        return False, report.errors[0] if report.errors else "Invalid SQL query"

    @staticmethod
    def add_limit(sql: str, max_rows: int = 1000) -> str:
        """Add or clamp a LIMIT clause to SQL."""
        sql = (sql or "").strip().rstrip(";")
        if not sql:
            return sql

        limit_match = re.search(r"\bLIMIT\s+(\d+)", sql, re.IGNORECASE)
        if limit_match:
            sql = re.sub(
                r"\bLIMIT\s+(\d+)",
                lambda match: f"LIMIT {min(int(match.group(1)), max_rows)}",
                sql,
                flags=re.IGNORECASE,
            )
        else:
            sql += f" LIMIT {max_rows}"

        return sql