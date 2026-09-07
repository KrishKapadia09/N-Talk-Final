import re

def _repair_common_schema_mismatches(sql: str) -> str:
    """Fix frequent SQL generation mismatches against known metadata tables."""
    repaired = sql

    # documents table has filename, not content/title.
    if re.search(r"\bfrom\s+documents\b", repaired, flags=re.IGNORECASE):
        repaired = re.sub(r"\bcontent\b", "filename", repaired, flags=re.IGNORECASE)
        repaired = re.sub(r"\btitle\b", "filename", repaired, flags=re.IGNORECASE)

    # clients table is client_masters in this project.
    repaired = re.sub(r"\bjoin\s+clients\b", "JOIN client_masters", repaired, flags=re.IGNORECASE)
    repaired = re.sub(r"\bfrom\s+clients\b", "FROM client_masters", repaired, flags=re.IGNORECASE)
    repaired = re.sub(r"\bc\.name\b", "c.client_name", repaired, flags=re.IGNORECASE)
    repaired = re.sub(r"\bclients\.name\b", "client_masters.client_name", repaired, flags=re.IGNORECASE)

    # datasets linkage uses owner_client_id, not client_id.
    repaired = re.sub(r"\bd\.client_id\b", "d.owner_client_id", repaired, flags=re.IGNORECASE)

    # datasets display name column is dataset_name in many deployments.
    if re.search(r"\bfrom\s+datasets\b", repaired, flags=re.IGNORECASE):
        repaired = re.sub(r"\bd\.name\b", "d.dataset_name", repaired, flags=re.IGNORECASE)

    # messages table is chat_messages in this project.
    repaired = re.sub(r"\bjoin\s+messages\b", "JOIN chat_messages", repaired, flags=re.IGNORECASE)
    repaired = re.sub(r"\bfrom\s+messages\b", "FROM chat_messages", repaired, flags=re.IGNORECASE)

    # Global safe mapping for username -> email (since no tables have username, only email)
    repaired = re.sub(r"\busername\b", "email", repaired, flags=re.IGNORECASE)

    # Safe mapping for clients.name -> client_name
    if re.search(r"\bclient_masters\b", repaired, flags=re.IGNORECASE) or re.search(r"\bclients\b", repaired, flags=re.IGNORECASE):
        repaired = re.sub(r"\bname\b", "client_name", repaired, flags=re.IGNORECASE)
        # Strip out non-existent contact_email column condition (without trailing \b)
        repaired = re.sub(r"\bOR\s+contact_email\s+ILIKE\s+'%[^']*%'", "", repaired, flags=re.IGNORECASE)
        repaired = re.sub(r"\bOR\s+contact_email\s+=\s+'[^']*'", "", repaired, flags=re.IGNORECASE)

    # Safe mapping for users
    if re.search(r"\busers\b", repaired, flags=re.IGNORECASE):
        # users table has full_name, not name
        repaired = re.sub(r"\bname\b", "full_name", repaired, flags=re.IGNORECASE)
        # users has no first_name/last_name (those are in internal_users)
        repaired = re.sub(r"\bfirst_name\b", "full_name", repaired, flags=re.IGNORECASE)
        repaired = re.sub(r"\blast_name\b", "full_name", repaired, flags=re.IGNORECASE)

    # Remove duplicate consecutive OR clauses or cleanup formatting anomalies
    repaired = re.sub(r"\bOR\s+OR\b", "OR", repaired, flags=re.IGNORECASE)

    return repaired

# Test cases
TEST_QUERIES = [
    "SELECT id, name, email, created_at FROM users WHERE name = 'jay' ORDER BY created_at DESC LIMIT 50",
    "SELECT 'users' AS source_table, id, username AS match_text FROM users WHERE username ILIKE '%jay%' OR first_name ILIKE '%jay%' OR last_name ILIKE '%jay%' OR email ILIKE '%jay%'",
    "SELECT 'clients' AS source_table, id, name AS match_text, created_at FROM client_masters WHERE name ILIKE '%jay%' OR contact_email ILIKE '%jay%'"
]

for q in TEST_QUERIES:
    print(f"Original: {q}")
    print(f"Repaired: {_repair_common_schema_mismatches(q)}\n")
