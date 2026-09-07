import os
import shutil

# Dynamically resolve backend root folder
src_dir = os.path.dirname(os.path.abspath(__file__))
dest_dir = os.path.join(src_dir, "scripts", "dev")

os.makedirs(dest_dir, exist_ok=True)

scripts = [
    "apply_sql_migration.py",
    "check_backend_startup.py",
    "check_db_counts.py",
    "check_schema_access_mode.py",
    "debug_pdf_extraction.py",
    "embedding_benchmark.py",
    "execute_repaired_queries.py",
    "inspect_sql_schema.py",
    "test_db_connection.py",
    "test_ocr_setup.py",
    "test_repairs.py",
    "test_sql_service.py",
    "update_internal_db_schema.py",
    "validate_rag_pipeline.py",
    "move_scripts.py"  # move itself last
]

for script in scripts:
    src_file = os.path.join(src_dir, script)
    if os.path.exists(src_file):
        dest_file = os.path.join(dest_dir, script)
        # Handle case where file is already in destination
        if src_file != dest_file:
            shutil.move(src_file, dest_file)
            print(f"Moved {script} to {dest_dir}")
    else:
        print(f"Skipped {script} (not found)")
