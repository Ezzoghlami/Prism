import os

files_to_fix = ["indexer.py", "rag_engine.py", "report_generator.py"]

for filename in files_to_fix:
    if not os.path.exists(filename): continue
    
    with open(filename, "r", encoding="utf-8") as f:
        content = f.read()
    
    content = content.replace("FROM cours c", "FROM courses c")
    content = content.replace("JOIN cours c", "JOIN courses c")
    
    if filename == "indexer.py":
        content = content.replace(
            "SELECT eg.id, eg.name, eg.grade_order, eg.description,", 
            "SELECT eg.id, eg.name, eg.grade_order,"
        )
        content = content.replace(
            "f\"Description: {r.description or 'none'}.\"", 
            "\"\""
        )
        
    with open(filename, "w", encoding="utf-8") as f:
        f.write(content)

print("SQL queries fixed!")
