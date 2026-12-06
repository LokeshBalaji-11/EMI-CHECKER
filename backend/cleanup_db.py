import os

paths_to_remove = [
    "backend/app/tickets/router.py",
    "backend/app/tickets/case_router.py",
    "backend/app/tickets/models.py",
    "backend/tests/test_unify_replies.py",
    "backend/tests/test_prevent_misuse.py",
    "backend/tests/test_guidance.py",
]

for p in paths_to_remove:
    if os.path.exists(p):
        os.remove(p)
