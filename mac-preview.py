"""Build unsigned preview bundles from verified Electron macOS archives."""
import hashlib,json,plistlib,stat,sys,zipfile,copy
from pathlib import Path
root=Path(__file__).resolve().parent
package=json.loads((root/'package.json').read_text())
version=package['version']
runtime=package['devDependencies']['electron']
checks=json.loads((root/'node_modules/electron/checksums.json').read_text())
dest=root/'dist'
dest.mkdir(exist_ok=True)
prefix='Focus Desktop.app/Contents/'
def write(z,name,data,mode=0o644):
    info=zipfile.ZipInfo(prefix+name)
    info.create_system=3
    info.external_attr=(stat.S_IFREG|mode)<<16
    z.writestr(info,data,compress_type=zipfile.ZIP_DEFLATED,compresslevel=3)
for arch in ('arm64','x64'):
    archive=next(Path(sys.argv[1]).rglob(f'electron-v{runtime}-darwin-{arch}.zip'))
    if hashlib.sha256(archive.read_bytes()).hexdigest()!=checks[archive.name]:
        raise RuntimeError('Unexpected Electron archive')
    target=dest/f'Focus-Mac-Preview-{version}-{arch}.zip'
    with zipfile.ZipFile(archive) as src,zipfile.ZipFile(target,'w') as out:
        for entry in src.infolist():
            info=copy.copy(entry)
            info.filename=prefix+'Resources/runtime/'+entry.filename
            out.writestr(info,src.read(entry),compresslevel=3)
        props=dict(CFBundleName='Focus Desktop',CFBundleDisplayName='Focus Desktop',CFBundleIdentifier=package['build']['appId'],CFBundleExecutable='Focus',CFBundleIconFile='icon.icns',CFBundlePackageType='APPL',CFBundleShortVersionString=version,CFBundleVersion=version,NSHighResolutionCapable=True)
        write(out,'Info.plist',plistlib.dumps(props))
        write(out,'Resources/icon.icns',(root/'icon.icns').read_bytes())
        write(out,'MacOS/Focus',b'#!/bin/sh\nset -eu\nbase="$(cd "$(dirname "$0")/../Resources" && pwd)"\nexec "$base/runtime/Electron.app/Contents/MacOS/Electron" "$base/client"\n',0o755)
        for f in [root/'package.json',*(root/'app').glob('*')]:
            write(out,'Resources/client/'+f.relative_to(root).as_posix(),f.read_bytes())
    with zipfile.ZipFile(target) as z:
        assert z.testzip() is None
        assert z.getinfo(prefix+'MacOS/Focus').external_attr>>16 & 0o111
        assert z.getinfo(prefix+'Resources/runtime/Electron.app/Contents/MacOS/Electron').external_attr>>16 & 0o111
        assert any(stat.S_ISLNK(i.external_attr>>16) for i in z.infolist())
        assert z.read(prefix+'Resources/client/app/main.cjs')==(root/'app/main.cjs').read_bytes()
        print(target.name,'OK')

