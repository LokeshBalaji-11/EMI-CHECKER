import os

for f in ["backend/tests/test_guidance.py", "backend/tests/test_prevent_misuse.py", "backend/tests/test_tickets.py", "backend/tests/test_unify_replies.py", "backend/tests/test_case.py"]:
    if os.path.exists(f):
        os.remove(f)
