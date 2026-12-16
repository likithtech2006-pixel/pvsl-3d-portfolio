"""Run from the project root after extracting the supplied MIT source under inputs/engine and npm ci there."""
from pathlib import Path
import re,subprocess,shutil
root=Path.cwd()
engine=root/'inputs/engine'
src=engine/'custom'
out=root/'assets/folio'
if out.exists():shutil.rmtree(out)
shutil.copytree(engine/'sources',src,dirs_exist_ok=True)
def patch(name,a,b):
 p=src/name
 s=p.read_text()
 assert a in s,a
 p.write_text(s.replace(a,b))
body=(src/'index.html').read_text().split('<body>')[1]
body=re.sub(r' (?:src|srcset)="(?!./index.js)[^"]+"','',body)
body=re.sub(r'href="[^"]+"','href="#"',body)
(src/'index.html').write_text('''<!doctype html><html><head><meta charset="utf-8"><title>PVSL • Folio Circuit</title>
<style>html,body,.game,canvas{margin:0;width:100%;height:100%;overflow:hidden;display:block}body>:not(.game),.game>:not(canvas){display:none!important}
@font-face{font-family:Nunito;src:url("./fonts/nunito.woff2")}@font-face{font-family:"Amatic SC";src:url("./fonts/amatic.woff2");font-weight:700}</style></head><body>'''+body)
(src/'index.js').write_text("""import './threejs-override.js'
import { Game } from './Game/Game.js'
import { connect } from './connect.js'
const game=new Game()
game.ticker.events.on('tick',()=>{if(!window.circuit && game.reveal?.step===2)connect(game)},996)
""")
patch('Game/Reveal.js','this.game.server.start()','')
patch('Game/Reveal.js','this.game.menu.preopen()','')
patch('Game/Quality.js','isMobile ? 1 : 0','1')
patch('Game/Rendering.js','this.game.ticker.update(elapsedTime)','if(!window.circuit?.paused)this.game.ticker.update(elapsedTime)')
patch('Game/ResourcesLoader.js','loader.preload()','')
patch('Game/Game.js','this.world.intro.updateProgress(1 - toLoad / total)','window.progress=1-toLoad/total; this.world.intro.updateProgress(window.progress)')
patch('Game/Game.js','this.init()','this.init().catch(e=>{window.failure=String(e);console.error(String(e),e?.stack)})')
patch('Game/Server.js',"localStorage.getItem('uuid')","'local'")
patch('Game/Title.js',"'Bruno'","'PV Sai Likith'")
area='Game/World/Areas/'
patch(area+'SocialArea.js',"'OnlyFans'","'Fan club'")
patch(area+'CareerArea.js','this.year.start = 2008','this.year.start = 2024')
patch(area+'CareerArea.js','Math.floor(this.year.offsetTarget)','Math.round(this.year.offsetTarget * 4 / this.year.size)')
for name in ['Projects','Lab']:
 patch(area+name+'Area.js',"getLoader('textureKtx')","getLoader('texture')")
patch('Game/World/ExplosiveCrates.js','this.game.achievements.setProgress(\'explosiveCrates\', crate.id)',"window.circuit?.award?.('TNT',150,'blast');this.game.achievements.setProgress('explosiveCrates', crate.id)")
patch('Game/World/Floor.js','Math.round(this.game.view.optimalArea.radius * 2) + 1','Math.max(99,Math.round(this.game.view.optimalArea.radius * 2) + 1)')
patch('Game/World/ExplosiveCrates.js','this.explode(crate)', '''if(this.game.physicalVehicle.position.distanceTo(crate.reference.position)<5 && window.circuit?.ready)this.explode(crate)''')
patch('Game/World/Areas/Area.js','this.frustum.alwaysVisible || circleIntersectsPolygon(', '''this.frustum.alwaysVisible || (window.circuit?.p?.overhead===false && this.frustum.position.distanceTo(this.game.player.position2)<this.frustum.radius+38) || circleIntersectsPolygon(''')
patch('Game/Cycles/Cycles.js','this.newAbsoluteProgressBinding.update()', '''this.newAbsoluteProgressBinding.update()
        if(this.duration===240)this.newAbsoluteProgress=this.game.ticker.elapsedScaled/240+0.09''')
patch('Game/World/Areas/LabArea.js','resource.flipY = false','loadedTexture.flipY = false')
patch('Game/World/Areas/ProjectsArea.js','resource.flipY = false','loadedTexture.flipY = false')
patch('index.html','Three.js Journey','PV Sai Likith')
patch('Game/World/Areas/SocialArea.js',"this.setOnlyFans()","")
patch('Game/World/Areas/TimeMachineArea.js',"'Time Machine'","'Project archive'")
patch('index.html','./fonts/nunito.woff2','./fonts/Pally-Medium.woff2')
patch('index.html','./fonts/amatic.woff2','./fonts/Pally-Bold.woff2')
# Retain node bindings for the engine without exposing the source portfolio's modal content.
p=src/'index.html'
head,body=p.read_text().split('<body>')
p.write_text(head+'<body>'+re.sub(r'(?<=>)[^<>]+(?=<)',lambda m:'' if len(m.group().strip())>30 else m.group().replace('Bruno Simon','PV Sai Likith'),body))
shutil.copyfile('adaptation/displays.mjs',engine/'displays.mjs')
subprocess.run(['node','displays.mjs'],cwd=engine,check=True)

patch('Game/InteractivePoints.js','item.interactCallback = interactCallback','item.text = text;item.interactCallback = interactCallback')
patch('Game/InteractivePoints.js','                        activeItem = item\n','                        activeItem = item;distance = itemDistance\n')
patch('Game/Audio.js','item.howl.mute(volume < 0.01)',"item.howl.mute(volume < 0.01 || !window.circuit?.fx)")
patch('Game/Audio.js','this.playlist.current.sound.play()',"""this.playlist.current.sound.volume(window.circuit?.music ? .2 : 0);this.playlist.current.sound.play()""")
p=src/'Game/Audio.js'
s=p.read_text()
p.write_text(s[:s.index('        // From local storage')]+'    }\n\n'+s[s.index('    update()'):])
patch('Game/World/Areas/SocialArea.js',"window.open(link.url, '_blank')","window.circuit?.action('contact',link.url)")
patch('Game/World/Areas/SocialArea.js',"else(link.modal)","else if(link.modal)")
patch('Game/World/Areas/TimeMachineArea.js',"window.open('https://2019.bruno-simon.com')","window.circuit?.action('archive')")
patch('Game/World/Areas/LabArea.js',"window.open(this.navigation.current.url, '_blank')","window.circuit?.action('github',this.navigation.current.url)")
patch('Game/World/Areas/ProjectsArea.js',"window.open(this.navigation.current.url, '_blank')","window.circuit?.action('project',this.navigation.index)")
patch('Game/World/Areas/LandingArea.js',"this.game.modals.open('map')","window.circuit?.action('map')")
patch('Game/World/Areas/LandingArea.js',"this.game.menu.open('controls')","window.circuit?.action('controls')")
patch('Game/World/Areas/AchievementsArea.js',"this.game.menu.open('achievements')","window.circuit?.action('achievements')")
patch('Game/World/Areas/BehindTheSceneArea.js',"this.game.menu.open('behindTheScene')","window.circuit?.action('behind')")
for name in ['BehindTheScene','Achievements','Landing']:
 patch(area+name+'Area.js','interactivePoint.hide()', 'interactivePoint.show()')
# Leave race and finish race share one cleanup path, including during the countdown.
race=src/area/'CircuitArea.js'
s=race.read_text()
s=s[:s.index('    finish(forced')] + '''    finish(forced = false)
    {
        if(this.state !== CircuitArea.STATE_RUNNING && !(forced && this.state === CircuitArea.STATE_STARTING))return
        this.state = CircuitArea.STATE_ENDING
        returnToCircuit(this,forced,{pending:CircuitArea.STATE_PENDING,player:Player.STATE_DEFAULT,locked:Player.STATE_LOCKED},
            (event,ms)=>window.circuit?.action(event,ms))
    }

''' +s[s.index('    update()',s.index('    finish(forced')):]
s=s.replace('NO SCORE YET TODAY','SET THE FIRST TIME').replace('this.startAnimation.interDuration = 2','this.startAnimation.interDuration = 1')
s=s.replace('checkpoint.reach()','{ checkpoint.reach(); if(this.state !== CircuitArea.STATE_RUNNING)return }')
s=s.replace('if(checkpoint !== this.checkpoints.target)','if(!this.timer.running || checkpoint !== this.checkpoints.target)')
s=s.replace('this.game.player.state = Player.STATE_DEFAULT','if(this.state === CircuitArea.STATE_RUNNING)this.game.player.state = Player.STATE_DEFAULT')
s=s.replace('this.state = CircuitArea.STATE_STARTING','this.game.view.focusPoint.isTracking=true; this.state = CircuitArea.STATE_STARTING')
# The default respawn is several metres behind the start gate. Use one
# native prompt for both the raceway spawn and the start gate.
patch('Game/InteractivePoints.js','const isIn = itemDistance < 2.5',"const isIn = itemDistance < (item.text === 'Start race!' ? 8.5 : 2.5)")
s=s.replace('if(!this.game.view.focusPoint.isTracking)', 'if(false)').replace('if(false)\n            {\n                gsap.delayedCall(2 + Math.random() * 3, () =>\n                {\n                    this.podium.popConfetti()\n                })\n            }','')
s=s.replace('this.references.items.get(\'interactivePoint\')[0].position,',"this.game.respawns.getByName('circuit').position.clone().setY(2.6).add(new THREE.Vector3(1.5,0,-1.8)),")
race.write_text("import {returnToCircuit} from '../../../race.js'\n"+s)
patch('Game/Overlay.js','duration: 2, onComplete:', 'duration: .32, onComplete:')
patch('Game/Overlay.js','duration: 4, onComplete:', 'duration: .48, onComplete:')
patch('Game/Rendering.js','if(!window.circuit?.paused)this.game.ticker.update(elapsedTime)', '''if(window.circuit?.paused){this.pauseStart??=elapsedTime;return}
            if(this.pauseStart!==undefined){this.pausedTime=(this.pausedTime||0)+elapsedTime-this.pauseStart;this.pauseStart=undefined}
            this.game.ticker.update(elapsedTime-(this.pausedTime||0))''')
patch('Game/Physics/PhysicsVehicle.js','this.controller.updateVehicle(delta)','if(!this.chassis.physical.body.isKinematic())this.controller.updateVehicle(delta)')
patch('Game/Physics/PhysicsVehicle.js','const inContact = this.controller.wheelIsInContact(i)','const inContact = !this.chassis.physical.body.isKinematic() && this.controller.wheelIsInContact(i)')
patch('Game/Physics/PhysicsVehicle.js','wheel.suspensionLength = this.controller.wheelSuspensionLength(i)','wheel.suspensionLength = this.chassis.physical.body.isKinematic() ? .56 : this.controller.wheelSuspensionLength(i)')
patch('Game/World/Areas/BowlingArea.js','this.game.audio.playlist.next()',"""window.circuit?.action('music');this.game.audio.playlist.next()""")
patch('Game/World/Areas/LabArea.js',"'Lab',","'Open Source',")

for file in (src/'Game').rglob('*.js'):
 assert 'window.open(' not in file.read_text(),file
for path in ['arcade.js','vehicles.js']:
 (src/path).write_text((root/path).read_text().replace("'./assets/vendor/three.module.js'","'three/webgpu'"))
shutil.copyfile('adaptation/wings.js',src/'wings.js')
shutil.copyfile('adaptation/race.js',src/'race.js')
shutil.copyfile('adaptation/connect.js',src/'connect.js')
shutil.copyfile('adaptation/vite.config.js',engine/'vite.pvsl.js')
subprocess.run(['./node_modules/.bin/vite','build','--config','vite.pvsl.js'],cwd=engine,check=True)
shutil.copyfile(engine/'license.md',out/'LICENSE.txt')
static=engine/'static'
for p in static.rglob('*'):
 if not p.is_file():continue
 name=str(p.relative_to(static))
 if name.startswith('sounds/') and (p.suffix=='.mp3' or p.name=='license.md'):
  (out/name).parent.mkdir(parents=True,exist_ok=True)
  shutil.copyfile(p,out/name)
  continue
 if name.startswith(('draco/gltf/','draco/draco_encoder','basis/','ui/map/map-day.png','ui/map/map-night.png')):continue
 if name.startswith(('career/','timeMachine/','projects/','lab/')):continue
 if name.startswith(('sounds/','social/','favicons/','projects/','lab/','fonts/','ui/')) and not name.startswith(('ui/map/map-','projects/images/','lab/images/')):continue
 if '-compressed' in name or p.suffix in ['.ktx','.ktx2'] and not name.startswith(('projects/','lab/')):continue
 if p.suffix not in ['.glb','.png','.webp','.ktx','.wasm','.js','.ktx2']:continue
 target=out/name
 target.parent.mkdir(parents=True,exist_ok=True)
 shutil.copyfile(p,target)

(out/'fonts').mkdir(exist_ok=True)
for f in ['Pally-Bold.ttf','Pally-Bold.woff2','Pally-Medium.woff2']:shutil.copyfile(static/'fonts'/f,out/'fonts'/f)
