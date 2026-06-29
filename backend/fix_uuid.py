import re
import sys

def replace_uuid(match):
    # Match Column(UUID(...), ...)
    # We'll replace the whole match with Column(String(36), ...)
    # We need to preserve other arguments.
    # Simple approach: replace 'UUID(as_uuid=True)' with 'String(36)'
    # and adjust default if present.
    # We'll do a more robust replacement by capturing the whole Column argument.
    # But for simplicity, we'll do string replacement for known patterns.
    text = match.group(0)
    # Replace UUID(as_uuid=True) with String(36)
    text = text.replace('UUID(as_uuid=True)', 'String(36)')
    # Also replace UUID(...) without as_uuid=True? Not present.
    return text

def fix_default(match):
    # Find lines with default=uuid.uuid4 and change to default=lambda: str(uuid.uuid4())
    # We'll do a separate pass.
    pass

def main():
    filename = 'app/models.py'
    with open(filename, 'r') as f:
        content = f.read()
    
    # Replace UUID(as_uuid=True) with String(36)
    new_content = re.sub(r'UUID\(as_uuid=True\)', 'String(36)', content)
    
    # Also replace default=uuid.uuid4 with default=lambda: str(uuid.uuid4())
    new_content = re.sub(r'default=uuid\.uuid4', r'default=lambda: str(uuid.uuid4())', new_content)
    
    with open(filename, 'w') as f:
        f.write(new_content)
    
    print('Updated models.py')

if __name__ == '__main__':
    main()
