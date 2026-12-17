import * as THREE from 'three/webgpu'
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js'
import { InteractivePoints } from '../../InteractivePoints.js'
import socialData from '../../../data/social.js'
import { Area } from './Area.js'

// Positions belong to the actual models. Reordering or omitting a URL must
// never move its neighbour's Enter prompt to a different symbol.
const signs = new Map([
    ['gitHub', 'GitHub'], ['linkedIn', 'LinkedIn'], ['mail', 'Email'],
    ['bluesky', 'LeetCode'] // reuse only this pedestal, replacing its mesh
])

function leetCodeSign(anchor) {
    const sign = new THREE.Group()
    sign.name = 'leetCodePhysicalFixed'
    sign.position.copy(anchor.position)
    sign.position.y -= .4
    const dark = new THREE.MeshStandardMaterial({color:0x182035,roughness:.5})
    dark.userData.prevent = true
    const panel = new THREE.Mesh(new RoundedBoxGeometry(1.67,1.74,.24,3,.15), dark)
    sign.add(panel)
    const blocker = new THREE.Object3D()
    blocker.name = 'cuboid'
    blocker.scale.set(1.67,1.74,.24)
    sign.add(blocker)
    function stroke(points,color) {
        const paint = new THREE.MeshStandardMaterial({color,emissive:color,emissiveIntensity:.35})
        paint.userData.prevent = true
        const vertices = points.map(([x,y])=>new THREE.Vector3(x,y,.15))
        for(const [i,p] of vertices.entries()) {
            const cap = new THREE.Mesh(new THREE.SphereGeometry(.078,12,8),paint)
            cap.position.copy(p)
            sign.add(cap)
            if(i===0)continue
            const start=vertices[i-1],len=start.distanceTo(p)
            const bar=new THREE.Mesh(new THREE.CylinderGeometry(.078,.078,len,12),paint)
            bar.position.lerpVectors(start,p,.5)
            bar.rotation.z=Math.atan2(p.y-start.y,p.x-start.x)-Math.PI/2
            sign.add(bar)
        }
    }
    stroke([[-.15,.22],[.04,.32],[.24,.32],[.43,.18]],0xffa514)
    stroke([[-.39,-.4],[-.17,-.59],[.07,-.61],[.26,-.55],[.44,-.4]],0xffa514)
    stroke([[.24,.64],[-.43,-.04],[-.47,-.22],[-.39,-.4]],0xffffff)
    stroke([[-.02,-.15],[.53,-.15]],0xb7c7d9)
    return sign
}

function prepareContacts(model) {
    const links = new Map(socialData.filter(link=>link.url?.trim()).map(link=>[link.name,link]))
    const contacts = []
    const center = model.getObjectByName('refCenter').position
    for(const item of [...model.children]) {
        if(/^ref(?:OnlyFans|Fan)$/i.test(item.name)) {
            item.removeFromParent()
            continue
        }
        const key = item.name.split('PhysicalDynamic')[0]
        if(!signs.has(key) && !/^(x|youtube|twitch|discord|onlyfans)$/i.test(key))continue
        const link = links.get(signs.get(key))
        if(!link) {
            item.removeFromParent()
            continue
        }
        let sign=item
        if(link.name==='LeetCode') {
            item.removeFromParent()
            sign=leetCodeSign(item)
            model.add(sign)
        } else {
            sign.name=key+'PhysicalFixed'
        }
        const offset = sign.position.clone().sub(center).setY(0)
        contacts.push({link,sign,offset})
    }
    // The source packs all nine bases and the central statue into one mesh.
    // Drop vacant pedestals and their collision boxes before Area adds physics.
    const keep=(x,z)=>Math.hypot(x,z)<2.5 ||
        contacts.some(({offset})=>Math.hypot(x-offset.x,z-offset.z)<1.65)
    const base=model.children.find(child=>child.isMesh && child.name.startsWith('Cube') && child.geometry.index)
    if(base) {
        const geometry=base.geometry.clone()
        const pos=geometry.attributes.position,indices=geometry.index.array,kept=[]
        for(let i=0;i<indices.length;i+=3) {
            const j=indices[i]
            if(keep(pos.getX(j),pos.getZ(j)))kept.push(j,indices[i+1],indices[i+2])
        }
        geometry.setIndex(kept)
        base.geometry=geometry
    }
    const fixed=model.children.find(child=>child.name.startsWith('physicalFixed'))
    for(const box of [...(fixed?.children||[])]) {
        if(box.name.startsWith('cuboid')&&!keep(box.position.x,box.position.z))box.removeFromParent()
    }
    return contacts
}

export class SocialArea extends Area {
    constructor(model) {
        const contacts=prepareContacts(model)
        super(model)
        this.center=this.references.items.get('center')[0].position
        this.statue={body:this.references.items.get('statue')[0].userData.object.physical.body,down:false}
        const buttons=this.game.inputs.interactiveButtons
        const clear=()=>buttons.removeItems(['interact'])
        for(const {link,sign,offset} of contacts) {
            const position=sign.position.clone().addScaledVector(offset.normalize(),-1.85).setY(1)
            this.game.interactivePoints.create(
                position,link.name,
                offset.x<0?InteractivePoints.ALIGN_LEFT:InteractivePoints.ALIGN_RIGHT,
                InteractivePoints.STATE_CONCEALED,
                ()=>window.circuit?.action('contact',link.url),
                ()=>buttons.addItems(['interact']),clear,clear
            )
        }
        this.events.on('boundingIn',()=>this.game.achievements.setProgress('areas','social'))
    }
    update() {
        if(!this.statue||this.statue.down||this.statue.body.isSleeping())return
        const up=new THREE.Vector3(0,1,0).applyQuaternion(this.statue.body.rotation())
        if(up.y<.25) {
            this.statue.down=true
            this.game.achievements.setProgress('statueDown',1)
        }
    }
}
