import os, subprocess, re

base = os.path.dirname(os.path.abspath(__file__))
p1 = open(os.path.join(base, 'part1_head_and_materials.html'), encoding='utf-8').read()
p2 = open(os.path.join(base, 'part2_architecture.js'), encoding='utf-8').read()
p3 = open(os.path.join(base, 'part3_furniture.js'), encoding='utf-8').read()
p4 = open(os.path.join(base, 'part4_controls_and_tour.js'), encoding='utf-8').read()
three_js = open(os.path.join(base, 'three.min.js'), encoding='utf-8').read()

html_no_three = (p1
    .replace('/* PART2_ARCHITECTURE_PLACEHOLDER */', p2)
    .replace('/* PART3_FURNITURE_PLACEHOLDER */', p3)
    .replace('/* PART4_CONTROLS_PLACEHOLDER */', p4)
)
m = re.search(r'<script>\s*(\(function\(\)\s*\{.*)\s*</script>', html_no_three, re.S)
assert m, 'Could not find app script'
syntax_path = os.path.join(base, 'syntax_check.js')
open(syntax_path, 'w', encoding='utf-8').write(m.group(1))
try:
    subprocess.run(['node', '--check', syntax_path], check=True)
finally:
    if os.path.exists(syntax_path):
        os.remove(syntax_path)
full_html = html_no_three.replace('<!-- THREE_BUNDLE_PLACEHOLDER -->', '<script>\n' + three_js + '\n</script>')
out = os.path.join(base, 'index.html')
open(out, 'w', encoding='utf-8').write(full_html)
print('BUILT index.html:', len(full_html.encode('utf-8')), 'bytes')
