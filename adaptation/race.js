// The native podium deliberately stops camera tracking. Bound its lifetime to
// the engine ticker, then restore driving before opening the timing panel.
export function returnToCircuit(race,forced,defaults,action){
 const game=race.game;
 race.startAnimation.timeline.pause();
 race.startAnimation.endCallback=null;
 race.timer.end();
 const ms=Math.round(race.timer.elapsedTime*1000);
 race.timer.running=false;
 race.checkpoints.target=null;
 race.checkpoints.doorTarget.mesh.visible=false;
 race.checkpoints.doorReached.mesh.visible=false;
 race.startingLights.reset();
 race.rails.deactivate();
 race.roadBody.setEnabled(false);
 game.world.floor?.physical.body.setEnabled(true);
 game.weather.override.end(0);
 game.dayCycles.override.end(0);
 game.world.explosiveCrates.reset();
 const r=game.respawns.getByName('circuit');
 const focus=game.view.focusPoint;
 race.bounds.isOut=false;
 race.menu.racingButtons.classList.remove('is-active');
 function restore(){
   race.timer.group.visible=false;
   if(race.celebration){
     race.podium.hide();
     race.celebration=null;
   }
   game.physicalVehicle.moveTo(r.position,r.rotation);
   focus.isTracking=true;
   focus.position.copy(r.position);
   focus.smoothedPosition.copy(r.position);
   game.player.state=defaults.player;
   game.inputs.filters.clear();
   game.inputs.filters.add('wandering');
   race.frustum.alwaysVisible=false;
   race.interactivePoint.show();
   race.state=defaults.pending;
   if(!forced)action('finish',ms);
 }
 if(forced){restore();game.overlay.hide();return}
 race.sounds.finish.play();
 game.player.state=defaults.locked;
 race.celebration={ms,elapsed:0,applause:false,restore};
 race.state=defaults.pending;
 game.physicalVehicle.moveTo(r.position,r.rotation);
 race.podium.show();
 focus.smoothedPosition.copy(race.podium.viewFocusPosition);
 race.timer.group.position.copy(race.timer.defaultPosition);
 game.overlay.hide();
 action('lap',ms);
 game.achievements.setProgress('circuitFinish',1);
 if(ms<30000)game.achievements.setProgress('circuitFinishFast',1);
}
export function advancePodium(race,dt){
 const show=race.celebration;
 if(!show)return;
 show.elapsed+=dt;
 if(!show.applause&&show.elapsed>=2){
   show.applause=true;
   race.sounds.applause.play();
   race.podium.popConfetti();
 }
 if(show.elapsed>=5.5)show.restore();
}
