import os
import sys
import argparse
from datetime import datetime
from collections import defaultdict

# Directories to ignore
IGNORE_DIRS = {
    # Version control & tooling
    '.git', '.github', '.svn', '.hg',
    # Package managers & caches
    'node_modules', '__pycache__', '.pytest_cache', '.mypy_cache', '.ruff_cache',
    '.cache', '.npm', '.turbo', '.parcel-cache',
    # Virtual environments
    'venv', '.venv', 'env', '.env',
    # Build outputs & coverage
    'dist', 'build', '.next', 'out', 'coverage', '.output', 'target',
    # IDE & editor folders
    '.idea', '.vscode', '.vs',
    # Flutter & Dart tooling
    '.dart_tool', '.pub-cache', 'ephemeral', 'Pods', '.symlinks',
    # Mobile native build & gradle cache
    '.gradle', '.kotlin',
    # Logs, scratch & temporary data
    'logs', 'vector_store', '.system_generated', 'scratch', 'temp', 'tmp'
}

# Exact filenames to ignore
IGNORE_FILES = {
    # Self & generated files
    'generate_docs.py', 'project_codebase.md',
    # Package lockfiles
    'package-lock.json', 'yarn.lock', 'pnpm-lock.yaml', 'bun.lock', 'pubspec.lock',
    # Mobile/Flutter metadata & local configs
    '.flutter-plugins-dependencies', '.flutter-plugins', '.metadata',
    'local.properties',
    # Gradle wrapper scripts
    'gradlew', 'gradlew.bat',
    # OS & editor junk
    '.DS_Store', 'Thumbs.db', 'desktop.ini'
}

# File extensions to ignore (binaries, archives, media, fonts, compiled code, intermediates)
IGNORE_EXTS = {
    # Compiled, native & intermediate build artifacts
    '.pyc', '.pyo', '.pyd', '.dll', '.exe', '.so', '.dylib',
    '.class', '.jar', '.war', '.aar', '.apk', '.aab', '.ipa',
    '.bin', '.iso', '.obj', '.o', '.dex', '.dill', '.node',
    '.wasm', '.stamp', '.symbols', '.sha1', '.ninja', '.cmake',
    '.flat', '.drc', '.keystream', '.kotlin_module', '.len',
    '.map', '.mf', '.probe', '.tab', '.tab_i', '.tag', '.z',
    # Archives & backups
    '.zip', '.tar', '.gz', '.tgz', '.7z', '.rar', '.bz2', '.bak', '.backup', '.swp', '.swo',
    # Images & icons
    '.png', '.jpg', '.jpeg', '.gif', '.ico', '.svg', '.webp', '.bmp', '.tiff', '.tif', '.avif',
    # Audio & video
    '.mp3', '.wav', '.ogg', '.mp4', '.webm', '.mov', '.avi', '.mkv',
    # Fonts
    '.woff', '.woff2', '.ttf', '.otf', '.eot', '.ttx',
    # Databases & data binary blobs
    '.db', '.sqlite', '.sqlite3', '.pkl', '.pickle', '.parquet',
    # Documents
    '.pdf', '.doc', '.docx', '.xls', '.xlsx', '.ppt', '.pptx',
    # Logs & IDE
    '.log', '.iml', '.ipr', '.iws'
}

# Extension to Markdown syntax highlighting mapping
LANG_MAP = {
    # Python
    '.py': 'python',
    '.pyi': 'python',
    # Dart / Flutter
    '.dart': 'dart',
    '.arb': 'json',
    # TypeScript / JavaScript / Web
    '.ts': 'typescript',
    '.tsx': 'typescript',
    '.mts': 'typescript',
    '.cts': 'typescript',
    '.js': 'javascript',
    '.jsx': 'javascript',
    '.mjs': 'javascript',
    '.cjs': 'javascript',
    '.html': 'html',
    '.htm': 'html',
    '.css': 'css',
    '.scss': 'scss',
    '.sass': 'sass',
    '.less': 'less',
    # Structured Data & Config
    '.json': 'json',
    '.jsonl': 'json',
    '.yaml': 'yaml',
    '.yml': 'yaml',
    '.toml': 'toml',
    '.xml': 'xml',
    '.ini': 'ini',
    '.cfg': 'ini',
    '.conf': 'ini',
    '.properties': 'ini',
    # SQL
    '.sql': 'sql',
    # Shell / Scripting
    '.sh': 'bash',
    '.bash': 'bash',
    '.zsh': 'bash',
    '.bat': 'batch',
    '.cmd': 'batch',
    '.ps1': 'powershell',
    '.psm1': 'powershell',
    # Docs & Text
    '.md': 'markdown',
    '.markdown': 'markdown',
    '.txt': 'text',
    '.csv': 'csv',
    # Mobile Native / JVM
    '.kt': 'kotlin',
    '.kts': 'kotlin',
    '.gradle': 'groovy',
    '.java': 'java',
    '.swift': 'swift',
    '.c': 'c',
    '.cpp': 'cpp',
    '.h': 'cpp',
    '.hpp': 'cpp'
}

def is_ignored_file(filename: str, file_path: str = None) -> bool:
    """Check if a file should be ignored based on name, extension, or pattern."""
    if filename in IGNORE_FILES:
        return True
    
    # Ignore hidden dotfiles, except environment examples/templates and dockerignore/gitignore
    if filename.startswith('.'):
        if filename in {'.env.example', '.env.template', '.env.sample', '.dockerignore', '.gitignore'}:
            return False
        # Ignore all real .env files and arbitrary hidden files
        return True

    # Check extension
    _, ext = os.path.splitext(filename.lower())
    if ext in IGNORE_EXTS:
        return True

    # Ignore editor temp files
    if filename.endswith('~') or filename.startswith('~'):
        return True

    # Filter 0-byte stray files without extensions
    if ext == '' and file_path and os.path.exists(file_path):
        if os.path.getsize(file_path) == 0 and filename.lower() not in {'dockerfile', 'modelfile', 'makefile', 'license', 'readme'}:
            return True

    return False

def get_language(filename: str) -> str:
    """Guess markdown code block language for a given filename."""
    lower_name = filename.lower()
    if lower_name == 'dockerfile' or lower_name.startswith('dockerfile.'):
        return 'dockerfile'
    if lower_name == 'modelfile':
        return 'dockerfile'
    if lower_name == 'jenkinsfile':
        return 'groovy'
    if lower_name.startswith('.env'):
        return 'bash'
    if lower_name == '.gitignore' or lower_name == '.dockerignore':
        return 'gitignore'

    _, ext = os.path.splitext(lower_name)
    return LANG_MAP.get(ext, '')

def build_tree_dict(rel_paths: list[str]) -> dict:
    """Build a nested dictionary representing directory hierarchy from relative paths."""
    tree = {}
    for path in rel_paths:
        parts = path.replace('\\', '/').split('/')
        curr = tree
        for part in parts[:-1]:
            curr = curr.setdefault(part, {})
        curr.setdefault('__files__', []).append(parts[-1])
    return tree

def render_tree(tree: dict, root_name: str = "chatbot") -> str:
    """Render a clean text tree from nested tree dictionary."""
    lines = [f"{root_name}/"]

    def _render(node: dict, current_indent: str):
        dirs = sorted([k for k in node.keys() if k != '__files__'])
        files = sorted(node.get('__files__', []))

        for d in dirs:
            lines.append(f"{current_indent}{d}/")
            _render(node[d], current_indent + "    ")

        for f in files:
            lines.append(f"{current_indent}{f}")

    _render(tree, "    ")
    return "\n".join(lines)

def generate_markdown(root_dir: str = None, output_filename: str = "project_codebase.md", max_file_size_kb: int = 300, tree_only: bool = False):
    if root_dir is None:
        root_dir = os.path.dirname(os.path.abspath(__file__))
    
    output_file = os.path.join(root_dir, output_filename)
    root_folder_name = os.path.basename(root_dir) or "chatbot"
    start_time = datetime.now()

    # Collect valid files and directories
    included_files = []
    total_lines = 0
    lang_stats = defaultdict(lambda: {"files": 0, "lines": 0})
    component_stats = defaultdict(lambda: {"files": 0, "lines": 0})

    for root, dirs, files in os.walk(root_dir):
        dirs[:] = sorted([d for d in dirs if d not in IGNORE_DIRS])
        for f in sorted(files):
            file_path = os.path.join(root, f)
            if not is_ignored_file(f, file_path):
                rel_path = os.path.relpath(file_path, root_dir)
                included_files.append((file_path, rel_path, f))

    # Read and pre-calculate statistics
    file_contents = {}
    for file_path, rel_path, filename in included_files:
        clean_rel = rel_path.replace('\\', '/')
        lang = get_language(filename) or "other"
        
        # Determine component
        first_segment = clean_rel.split('/')[0]
        if first_segment in ['backend', 'frontend', 'mobile_app']:
            component = first_segment
        else:
            component = "root / configuration"

        file_size_kb = os.path.getsize(file_path) / 1024.0
        line_count = 0
        content_text = ""
        is_omitted = file_size_kb > max_file_size_kb

        if not tree_only and not is_omitted:
            try:
                with open(file_path, 'r', encoding='utf-8', errors='replace') as code_file:
                    content_text = code_file.read()
                    line_count = content_text.count('\n') + (1 if content_text else 0)
            except Exception as e:
                content_text = f"// Error reading file: {e}\n"
        elif is_omitted:
            try:
                with open(file_path, 'r', encoding='utf-8', errors='replace') as code_file:
                    line_count = sum(1 for _ in code_file)
            except Exception:
                line_count = 0

        total_lines += line_count
        lang_stats[lang]["files"] += 1
        lang_stats[lang]["lines"] += line_count
        component_stats[component]["files"] += 1
        component_stats[component]["lines"] += line_count

        file_contents[clean_rel] = {
            "path": file_path,
            "filename": filename,
            "lang": lang,
            "size_kb": file_size_kb,
            "is_omitted": is_omitted,
            "lines": line_count,
            "content": content_text
        }

    # Write Markdown documentation
    with open(output_file, 'w', encoding='utf-8', errors='replace') as out:
        out.write("# Project Codebase Documentation\n\n")
        out.write(f"> **Generated:** {start_time.strftime('%Y-%m-%d %H:%M:%S')}  \n")
        out.write(f"> **Total Documented Files:** {len(included_files)}  \n")
        out.write(f"> **Total Lines of Code:** {total_lines:,}  \n\n")

        # Overview Table: Components
        out.write("## 1. Architecture & Component Summary\n\n")
        out.write("| Component | Subsystem / Focus | Files | Lines of Code |\n")
        out.write("| :--- | :--- | :---: | :---: |\n")
        
        comp_descriptions = {
            "backend": "FastAPI, SQLAlchemy, pgvector, OCR & RAG Services",
            "frontend": "React 19, Vite, Tailwind CSS, Redux Web Client",
            "mobile_app": "Flutter / Dart Mobile App & Preview Workspace",
            "root / configuration": "Docker Compose, Environment Templates, Root Tooling"
        }
        
        for comp, desc in comp_descriptions.items():
            if comp in component_stats:
                data = component_stats[comp]
                out.write(f"| **`{comp}`** | {desc} | {data['files']} | {data['lines']:,} |\n")
        out.write("\n")

        # Overview Table: Languages
        out.write("### Language Breakdown\n\n")
        out.write("| Language | Files | Lines of Code |\n")
        out.write("| :--- | :---: | :---: |\n")
        for lang_name, data in sorted(lang_stats.items(), key=lambda item: item[1]['lines'], reverse=True):
            out.write(f"| `{lang_name}` | {data['files']} | {data['lines']:,} |\n")
        out.write("\n---\n\n")

        # Section 2: Directory & File Structure
        out.write("## 2. Directory & File Structure\n\n```text\n")
        tree_dict = build_tree_dict([rel for _, rel, _ in included_files])
        out.write(render_tree(tree_dict, root_name=root_folder_name))
        out.write("\n```\n\n---\n\n")

        if tree_only:
            print(f"Tree and summary generated successfully. Output saved to: {output_file}")
            return

        # Section 3: File Contents
        out.write("## 3. File Contents\n\n")
        
        for _, rel_path, filename in included_files:
            clean_rel = rel_path.replace('\\', '/')
            info = file_contents.get(clean_rel, {})
            
            out.write(f"### `{clean_rel}`\n\n")
            
            if info.get("is_omitted", False):
                out.write(f"> [!NOTE]\n> *File content omitted ({info['size_kb']:.1f} KB exceeds {max_file_size_kb} KB limit).*\n\n")
                continue

            lang = get_language(filename)
            out.write(f"```{lang}\n")
            out.write(info.get("content", ""))
            out.write("\n```\n\n")

    elapsed = (datetime.now() - start_time).total_seconds()
    print(f"Done! Generated '{output_filename}' in {elapsed:.2f}s.")
    print(f"Total files documented: {len(included_files)}")
    print(f"Total lines of code: {total_lines:,}")

if __name__ == "__main__":
    parser = argparse.ArgumentParser(description="Generate comprehensive project codebase documentation in Markdown.")
    parser.add_argument("--output", "-o", default="project_codebase.md", help="Output markdown filename (default: project_codebase.md)")
    parser.add_argument("--max-size-kb", "-s", type=int, default=300, help="Max file size in KB before truncating content (default: 300)")
    parser.add_argument("--tree-only", "-t", action="store_true", help="Only output the architecture summary and file structure tree")
    
    args = parser.parse_args()
    generate_markdown(
        output_filename=args.output,
        max_file_size_kb=args.max_size_kb,
        tree_only=args.tree_only
    )


