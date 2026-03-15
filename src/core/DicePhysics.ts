import * as CANNON from 'cannon-es';

// Physics world configuration
export function createDiceWorld() {
    const world = new CANNON.World({
        gravity: new CANNON.Vec3(0, 2000, 0), // Positive Y is DOWN in CSS
    });

    // Material setup for bounce
    const diceMaterial = new CANNON.Material('dice');
    const floorMaterial = new CANNON.Material('floor');
    const wallMaterial = new CANNON.Material('wall');

    const diceFloorContact = new CANNON.ContactMaterial(floorMaterial, diceMaterial, {
        friction: 0.3,
        restitution: 0.5, // Bounciness
    });
    world.addContactMaterial(diceFloorContact);

    const diceWallContact = new CANNON.ContactMaterial(wallMaterial, diceMaterial, {
        friction: 0.4,
        restitution: 0.6,
    });
    world.addContactMaterial(diceWallContact);

    const diceDiceContact = new CANNON.ContactMaterial(diceMaterial, diceMaterial, {
        friction: 0.3,
        restitution: 0.7,
    });
    world.addContactMaterial(diceDiceContact);

    // Floor (which is at the bottom of the screen)
    // Use a very thick Box instead of a Plane to prevent "tunneling" (falling through)
    const floorShape = new CANNON.Box(new CANNON.Vec3(500, 50, 500));
    const floorBody = new CANNON.Body({ mass: 0, material: floorMaterial });
    floorBody.addShape(floorShape);
    floorBody.position.set(0, 100, 0); // Floor surface is around Y=50
    world.addBody(floorBody);

    // Walls (tray boundaries)
    // Make them extremely thick to prevent high-velocity dice from passing through
    const horizontalWallShape = new CANNON.Box(new CANNON.Vec3(500, 200, 50));
    const verticalWallShape = new CANNON.Box(new CANNON.Vec3(50, 200, 500));

    const topWall = new CANNON.Body({ mass: 0, material: wallMaterial });
    topWall.addShape(horizontalWallShape);
    topWall.position.set(0, -50, -150);
    world.addBody(topWall);

    const bottomWall = new CANNON.Body({ mass: 0, material: wallMaterial });
    bottomWall.addShape(horizontalWallShape);
    bottomWall.position.set(0, -50, 150);
    world.addBody(bottomWall);

    const leftWall = new CANNON.Body({ mass: 0, material: wallMaterial });
    leftWall.addShape(verticalWallShape);
    leftWall.position.set(-150, -50, 0);
    world.addBody(leftWall);

    const rightWall = new CANNON.Body({ mass: 0, material: wallMaterial });
    rightWall.addShape(verticalWallShape);
    rightWall.position.set(150, -50, 0);
    world.addBody(rightWall);

    return { world, diceMaterial };
}

// 3D rotations required to face a specific number UP on our CSS dice layout
// Assuming standard CSS 3D die: 
// 1 = front (0,0,0) -> to face up, rotateX(90deg)
// 6 = back (rotateY(180)) -> to face up, rotateX(-90deg)
// 2 = right (rotateY(90)) -> to face up, rotateZ(90deg)
// 5 = left (rotateY(-90)) -> to face up, rotateZ(-90deg)
// 3 = top (rotateX(90)) -> already facing up, rotate(0,0,0)
// 4 = bottom (rotateX(-90)) -> to face up, rotateX(180)

export const getTargetQuaternionForNumber = (num: number): CANNON.Quaternion => {
    const q = new CANNON.Quaternion();
    switch (num) {
        case 1: q.setFromAxisAngle(new CANNON.Vec3(1, 0, 0), Math.PI / 2); break;
        case 6: q.setFromAxisAngle(new CANNON.Vec3(1, 0, 0), -Math.PI / 2); break;
        case 2: q.setFromAxisAngle(new CANNON.Vec3(0, 0, 1), Math.PI / 2); break;
        case 5: q.setFromAxisAngle(new CANNON.Vec3(0, 0, 1), -Math.PI / 2); break;
        case 3: q.set(0, 0, 0, 1); break; // Identity
        case 4: q.setFromAxisAngle(new CANNON.Vec3(1, 0, 0), Math.PI); break;
        default: q.set(0, 0, 0, 1);
    }
    return q;
}; // End of getTargetQuaternionForNumber

export const quaternionToCSS = (q: CANNON.Quaternion): string => {
    const axis = new CANNON.Vec3();
    q.toAxisAngle(axis);

    // In newer cannon-es, toAxisAngle(targetVec) returns the angle or we can get it from an array
    // Let's use an array destructuring which is the modern standard: [axis, angle] = q.toAxisAngle()

    const result = q.toAxisAngle();
    const outAxis = result[0];
    const angle = result[1];

    // Prevent NaN or extreme values if the quaternion is identity (angle 0 => axis might be anything or NaN)
    if (isNaN(outAxis.x) || isNaN(outAxis.y) || isNaN(outAxis.z) || Math.abs(angle) < 0.001) {
        return `rotate3d(1, 0, 0, 0rad)`;
    }

    return `rotate3d(${outAxis.x.toFixed(4)}, ${outAxis.y.toFixed(4)}, ${outAxis.z.toFixed(4)}, ${angle.toFixed(4)}rad)`;
};

export type FaceName = 'front' | 'back' | 'top' | 'bottom' | 'left' | 'right';

const faceNormals: Record<FaceName, CANNON.Vec3> = {
    front: new CANNON.Vec3(0, 0, 1),
    back: new CANNON.Vec3(0, 0, -1),
    top: new CANNON.Vec3(0, 1, 0),
    bottom: new CANNON.Vec3(0, -1, 0),
    left: new CANNON.Vec3(-1, 0, 0),
    right: new CANNON.Vec3(1, 0, 0),
};

// Determines which CSS face is currently pointing backwards (-Z) so that it faces the user (who is +Z).
// Wait, in standard 3D CSS, Z goes towards the user. UP on screen is -Y.
// So the face that lands "UP" (visible to user) is the face pointing towards -Z?
// No, the dice fall onto the XZ plane. The floor is at Y=100.
// If the floor faces -Y, then the face of the die resting on the floor points +Y.
// The top face of the die (visible to user looking down) points -Y (UP on screen).
// Let's find which local normal rotates to most closely match -Y.

export const getTopFace = (q: CANNON.Quaternion): FaceName => {
    let maxDot = -Infinity;
    let topFace: FaceName = 'top';

    const upOnScreen = new CANNON.Vec3(0, -1, 0); // -Y is UP in CSS 3D space

    for (const [face, normal] of Object.entries(faceNormals)) {
        const rotatedNormal = new CANNON.Vec3();
        q.vmult(normal, rotatedNormal);

        // Dot product with our definition of UP
        const dot = rotatedNormal.dot(upOnScreen);

        if (dot > maxDot) {
            maxDot = dot;
            topFace = face as FaceName;
        }
    }

    return topFace;
};

// Helper: Given we know which face ended up on top, we need to map the faces so the required value is there.
// A standard die has opposite sides sum to 7. We can just dynamically assign values to faces.
export const generateFaceMap = (targetValue: number, topFace: FaceName): Record<FaceName, number> => {
    // We want targetValue to go to 'topFace'.
    // And targetValue's opposite (7 - targetValue) must go to the opposite of 'topFace'.

    const opposites: Record<FaceName, FaceName> = {
        front: 'back', back: 'front',
        top: 'bottom', bottom: 'top',
        left: 'right', right: 'left'
    };

    const map: Partial<Record<FaceName, number>> = {};
    map[topFace] = targetValue;
    map[opposites[topFace]] = 7 - targetValue;

    // Fill the rest with the remaining 4 numbers ensuring opposites sum to 7
    let available = [1, 2, 3, 4, 5, 6].filter(n => n !== targetValue && n !== (7 - targetValue));

    for (const face of Object.keys(opposites) as FaceName[]) {
        if (!map[face]) {
            const val = available.pop()!;
            map[face] = val;
            map[opposites[face]] = 7 - val;
            available = available.filter(n => n !== (7 - val)); // remove opposite from available
        }
    }

    return map as Record<FaceName, number>;
};

export interface PhysicsState {
    p1: { x: number, y: number, z: number },
    q1: CANNON.Quaternion,
    p2: { x: number, y: number, z: number },
    q2: CANNON.Quaternion
}

// Pre-simulate the dice throw
export const preSimulateDice = (turn: 'WHITE' | 'BLACK'): { states: PhysicsState[], finalQ1: CANNON.Quaternion, finalQ2: CANNON.Quaternion } | null => {
    try {
        const { world } = createDiceWorld();

        // Create bodies
        const mass = 50;
        const shape = new CANNON.Box(new CANNON.Vec3(15, 15, 15)); // Half-extents of a 30x30x30 die

        const die1 = new CANNON.Body({ mass });
        die1.addShape(shape);

        const die2 = new CANNON.Body({ mass });
        die2.addShape(shape);

        // Initial positions based on turn
        // Top of screen is Y= -something. Let's start safely above floor.
        const startX = turn === 'WHITE' ? 100 : -100;
        die1.position.set(startX, -150, -20);
        die2.position.set(startX, -150, 20);

        // Random initial rotations
        die1.quaternion.setFromEuler(Math.random() * Math.PI, Math.random() * Math.PI, Math.random() * Math.PI);
        die2.quaternion.setFromEuler(Math.random() * Math.PI, Math.random() * Math.PI, Math.random() * Math.PI);

        // Limit the impulse slightly to avoid extreme velocities
        const forceX = turn === 'WHITE' ? -25000 : 25000;
        die1.applyImpulse(new CANNON.Vec3(forceX + (Math.random() - 0.5) * 5000, 10000, (Math.random() - 0.5) * 5000), new CANNON.Vec3(0, 0, 0));
        die2.applyImpulse(new CANNON.Vec3(forceX + (Math.random() - 0.5) * 5000, 10000, (Math.random() - 0.5) * 5000), new CANNON.Vec3(0, 0, 0));

        // Spin
        die1.angularVelocity.set((Math.random() - 0.5) * 15, (Math.random() - 0.5) * 15, (Math.random() - 0.5) * 15);
        die2.angularVelocity.set((Math.random() - 0.5) * 15, (Math.random() - 0.5) * 15, (Math.random() - 0.5) * 15);

        world.addBody(die1);
        world.addBody(die2);

        const states: PhysicsState[] = [];
        const timeStep = 1 / 60;
        let ticks = 0;
        const MAX_TICKS = 150;

        // Simulate until both dice are almost stationary or max time reached (e.g 2.5 seconds)
        while (ticks < MAX_TICKS) {
            world.step(timeStep);

            // Protect against NaN
            if (isNaN(die1.position.x) || isNaN(die2.position.x)) {
                console.error("DicePhysics: NaN produced during simulation.");
                return null;
            }

            states.push({
                p1: { x: die1.position.x, y: die1.position.y, z: die1.position.z },
                q1: die1.quaternion.clone(),
                p2: { x: die2.position.x, y: die2.position.y, z: die2.position.z },
                q2: die2.quaternion.clone()
            });

            ticks++;

            // Break early if sleeping (very low velocity) after at least 30 ticks to ensure they fell
            if (ticks > 30) {
                const v1 = die1.velocity.lengthSquared();
                const w1 = die1.angularVelocity.lengthSquared();
                const v2 = die2.velocity.lengthSquared();
                const w2 = die2.angularVelocity.lengthSquared();
                if (v1 < 10 && w1 < 0.1 && v2 < 10 && w2 < 0.1) {
                    // Add a few padding ticks to settle completely
                    for (let i = 0; i < 10; i++) {
                        world.step(timeStep);
                        states.push({
                            p1: { x: die1.position.x, y: die1.position.y, z: die1.position.z },
                            q1: die1.quaternion.clone(),
                            p2: { x: die2.position.x, y: die2.position.y, z: die2.position.z },
                            q2: die2.quaternion.clone()
                        });
                    }
                    break;
                }
            }
        }

        return {
            states,
            finalQ1: die1.quaternion,
            finalQ2: die2.quaternion
        };
    } catch (e) {
        console.error("DicePhysics engine failed:", e);
        return null;
    }
};
