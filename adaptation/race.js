// This runs inside the supplied CircuitArea. Finish the physics transition before
// notifying the UI. The leaderboard can be offline or paused without blocking a return.
export function returnToCircuit(race,forced,defaults,onFinish){
 const game=race.game;
 race.startAnimation.timeline.pause();
 race.startAnimation.endCallback=null;
 race.timer.end();
 const ms=Math.round(race.timer.elapsedTime*1000);
 race.timer.running=false;
 race.timer.group.visible=false;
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
 game.physicalVehicle.moveTo(r.position,r.rotation);
 game.view.focusPoint.isTracking=true;
 game.view.focusPoint.position.copy(r.position);
 game.view.focusPoint.smoothedPosition.copy(r.position);
 game.player.state=defaults.player;
 game.inputs.filters.clear();
 game.inputs.filters.add('wandering');
 race.frustum.alwaysVisible=false;
 race.bounds.isOut=false;
 race.menu.racingButtons.classList.remove('is-active');
 race.interactivePoint.show();
 race.state=defaults.pending;
 game.overlay.hide();
 if(forced)return;
 onFinish(ms);
 race.sounds.finish.play();
 game.world.confetti?.pop(race.podium.confettiPositionA);
 game.world.confetti?.pop(race.podium.confettiPositionB);
 game.achievements.setProgress('circuitFinish',1);
 if(ms<30000)game.achievements.setProgress('circuitFinishFast',1);
 race.sounds.applause.play();
}
