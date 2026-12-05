"""Make a new Magical Waterpark release.
usage: python3 release.py SRC_DIR BUILD NOTES_JSON OUT_DIR
Sets the build number and "what's new" notes in index.html, writes version.json and sw.js,
then copies the site into OUT_DIR/magical-waterpark and zips it."""
import json, os, re, shutil, sys, subprocess
src, build, notes_path, out = sys.argv[1], int(sys.argv[2]), sys.argv[3], sys.argv[4]
notes = [str(n) for n in json.load(open(notes_path))]
idx = os.path.join(src, 'index.html'); s = open(idx).read()
s, n = re.subn(r"const APP_BUILD=\d+,APP_NOTES=\[.*?\];", "const APP_BUILD=%d,APP_NOTES=%s;" % (build, json.dumps(notes)), s, count=1, flags=re.S)
assert n == 1, 'APP_BUILD line not found'
open(idx, 'w').write(s)
json.dump({"build": build, "title": "Matt made this better!", "notes": notes}, open(os.path.join(src, 'version.json'), 'w'), indent=2)
def walk(d):
    out = []
    for root, _, fs in os.walk(os.path.join(src, d)):
        for f in fs:
            out.append(os.path.relpath(os.path.join(root, f), src).replace(os.sep, '/'))
    return sorted(out)
DIRS = [d for d in ['icons', 'assets', 'js'] if os.path.isdir(os.path.join(src, d))]
files = ['./', 'index.html', 'manifest.webmanifest'] + [f for d in DIRS for f in walk(d)]
sw = """// Magical Waterpark offline helper (made by release.py). VERSION changes with every update.
const VERSION='mw2-b%d';
const FILES=%s;
// save every file for offline play; the new copy waits until the player taps Update
self.addEventListener('install',e=>{e.waitUntil(caches.open(VERSION).then(c=>c.addAll(FILES.map(f=>new Request(f,{cache:'reload'})))));});
self.addEventListener('message',e=>{if(e.data&&e.data.type==='SKIP_WAITING')self.skipWaiting();});
self.addEventListener('activate',e=>{e.waitUntil(caches.keys().then(ks=>Promise.all(ks.filter(k=>k!==VERSION&&k.indexOf('mw2-')===0).map(k=>caches.delete(k)))).then(()=>self.clients.claim()));});
self.addEventListener('fetch',e=>{
  const r=e.request;if(r.method!=='GET')return;
  const u=new URL(r.url);
  if(u.origin===location.origin&&/\\/version\\.json$/.test(u.pathname))return; // always ask the website which version is newest
  const own=caches.open(VERSION);
  if(r.mode==='navigate'||(u.origin===location.origin&&/\\/(index\\.html)?$/.test(u.pathname))){
    e.respondWith(own.then(c=>c.match('index.html')).then(hit=>hit||fetch(r)));return;}
  e.respondWith(own.then(c=>c.match(r).then(hit=>hit||fetch(r).then(res=>{if(res.ok||res.type==='opaque')c.put(r,res.clone());return res;}))));
});
""" % (build, json.dumps(files))
open(os.path.join(src, 'sw.js'), 'w').write(sw)
site = os.path.join(out, 'magical-waterpark')
shutil.rmtree(out, ignore_errors=True); os.makedirs(site)
for f in ['index.html', 'manifest.webmanifest', 'sw.js', 'version.json']: shutil.copy(os.path.join(src, f), site)
for d in DIRS: shutil.copytree(os.path.join(src, d), os.path.join(site, d))
# files sit at the top of the zip so Netlify Drop can take the zip as-is
zp=os.path.join(out,'magical-waterpark.zip')
if os.path.exists(zp): os.remove(zp)
subprocess.run(['zip', '-qr', '-X', zp, '.', '-x', '.*', '_host.html'], cwd=os.path.join(out,'magical-waterpark'), check=True)
print('build', build, 'ready:', os.path.join(out, 'magical-waterpark.zip'))
