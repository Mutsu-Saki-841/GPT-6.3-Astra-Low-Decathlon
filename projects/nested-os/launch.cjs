const path=require('path'),local=path.resolve('node_modules/electron/dist/electron.exe')
delete process.env.ELECTRON_RUN_AS_NODE
const child=require('child_process').spawn(require('fs').existsSync(local)?local:'C:/codex/Decathlon-AstraLow/setup6/node_modules/electron/dist/electron.exe',['.',...process.argv.slice(2)],{stdio:'inherit'})
child.on('exit',code=>process.exit(code||0))
