// Nach dem Packen: Symbol und Versionsangaben in die .exe schreiben (ohne Wine, mit resedit).
const path = require('path');
const fs = require('fs');

exports.default = async function (ctx) {
  if (ctx.electronPlatformName !== 'win32') return;
  const { NtExecutable, NtExecutableResource, Resource, Data } = await import('resedit');
  const info = ctx.packager.appInfo;
  const exe = path.join(ctx.appOutDir, info.productFilename !== info.productName ? info.productFilename + '.exe' : 'Fussballrechner.exe');
  const file = fs.existsSync(exe) ? exe : path.join(ctx.appOutDir, 'Fussballrechner.exe');
  const pe = NtExecutable.from(fs.readFileSync(file));
  const res = NtExecutableResource.from(pe);
  const ico = Data.IconFile.from(fs.readFileSync(path.join(__dirname, 'build', 'icon.ico')));
  const old = Resource.IconGroupEntry.fromEntries(res.entries);
  const id = old.length ? old[0].id : 1, lang = old.length ? old[0].lang : 1033;
  Resource.IconGroupEntry.replaceIconsForResource(res.entries, id, lang, ico.icons.map((i) => i.data));
  const vi = Resource.VersionInfo.fromEntries(res.entries)[0] || Resource.VersionInfo.createEmpty();
  const v = info.version.split('.').map(Number);
  vi.setFileVersion(v[0], v[1], v[2], 0, 1033);
  vi.setProductVersion(v[0], v[1], v[2], 0, 1033);
  vi.setStringValues({ lang: 1033, codepage: 1200 }, {
    FileDescription: 'Fußballrechner', ProductName: 'Fußballrechner', CompanyName: 'Mastfrosch',
    OriginalFilename: 'Fussballrechner.exe', InternalName: 'Fussballrechner', LegalCopyright: ''
  });
  vi.outputToResourceEntries(res.entries);
  res.outputResource(pe);
  fs.writeFileSync(file, Buffer.from(pe.generate()));
  console.log('  • Symbol und Version gesetzt:', path.basename(file));
};
