import base64,io,os
from PIL import Image
H=os.path.dirname(os.path.abspath(__file__))+'/';S=H+'../claude-artifact/';D=H+'fail-untuk-ditampal/';os.makedirs(D,exist_ok=True)
css=open(S+'style.css').read()
app=open(S+'app.js').read()
shim=open(H+'gas-shim.js').read()
im=Image.open(S+'logo.png').convert('RGBA');im.thumbnail((200,200));b=io.BytesIO();im.save(b,'PNG',optimize=True)
logo='data:image/png;base64,'+base64.b64encode(b.getvalue()).decode()
for name,txt in [('app',app),('shim',shim)]:
    assert '</script' not in txt.lower(),name
open(D+'style.html','w').write('<style>\n'+css+'\n</style>\n')
open(D+'logo.html','w').write('<script>window.OPR_LOGO="'+logo+'";window.OPR_DEFER=true;</script>\n')
open(D+'app.html','w').write('<script>\n'+app+'\n</script>\n')
open(D+'shim.html','w').write('<script>\n'+shim+'\n</script>\n')
open(D+'index.html','w').write('''<!DOCTYPE html>
<html lang="ms">
<head>
<base target="_top">
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>Sistem OPR SK LB Johnson</title>
<?!= include('style') ?>
<?!= include('logo') ?>
<script src="https://cdnjs.cloudflare.com/ajax/libs/react/18.2.0/umd/react.production.min.js"></script>
<script src="https://cdnjs.cloudflare.com/ajax/libs/react-dom/18.2.0/umd/react-dom.production.min.js"></script>
<script src="https://unpkg.com/htm@3.1.1/dist/htm.umd.js"></script>
<script src="https://cdnjs.cloudflare.com/ajax/libs/html2canvas/1.4.1/html2canvas.min.js"></script>
<script src="https://cdnjs.cloudflare.com/ajax/libs/jspdf/2.5.1/jspdf.umd.min.js"></script>
</head>
<body>
<div id="root"></div>
<?!= include('shim') ?>
<?!= include('app') ?>
</body>
</html>
''')
print({f:os.path.getsize(D+f) for f in os.listdir(D)})
