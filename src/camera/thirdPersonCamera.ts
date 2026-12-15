import * as THREE from 'three';
import { groundHeightAt } from '../world/terrain';

const _lookTarget = new THREE.Vector3();
const _desiredPos = new THREE.Vector3();

export class ThirdPersonCamera {
  public yaw = 0;
  public pitch = 0.34;
  public distance = 7.4;
  public targetDistance = 7.4;
  public shakeTrauma = 0;
  public currentFov = 58;
  private currentPos = new THREE.Vector3(0, 5, 10);
  private currentLook = new THREE.Vector3(0, 1.5, 0);

  constructor(public camera: THREE.PerspectiveCamera) {
    this.camera.fov = this.currentFov;
    this.camera.updateProjectionMatrix();
  }

  public addLookDelta(dx: number, dy: number, sensitivity: number, invertY: boolean): void {
    const scale = 0.0024 * sensitivity;
    this.yaw -= dx * scale;
    const ySign = invertY ? -1 : 1;
    this.pitch = THREE.MathUtils.clamp(this.pitch + dy * scale * ySign, -0.25, 1.18);
  }

  public addZoom(deltaY: number): void {
    this.targetDistance = THREE.MathUtils.clamp(this.targetDistance + deltaY * 0.006, 4.2, 13.5);
  }

  public triggerShake(amount: number): void {
    this.shakeTrauma = Math.min(1.0, this.shakeTrauma + amount);
  }

  public getForwardXZ(out: THREE.Vector3): THREE.Vector3 {
    out.set(-Math.sin(this.yaw), 0, -Math.cos(this.yaw)).normalize();
    return out;
  }

  public getRightXZ(out: THREE.Vector3): THREE.Vector3 {
    out.set(Math.cos(this.yaw), 0, -Math.sin(this.yaw)).normalize();
    return out;
  }

  public update(
    dt: number,
    playerPos: THREE.Vector3,
    lockTargetPos: THREE.Vector3 | null,
    isSprinting: boolean,
  ): void {
    // Soft lock-on yaw alignment
    if (lockTargetPos) {
      const dx = lockTargetPos.x - playerPos.x;
      const dz = lockTargetPos.z - playerPos.z;
      const targetYaw = Math.atan2(-dx, -dz);
      let diff = targetYaw - this.yaw;
      while (diff > Math.PI) diff -= Math.PI * 2;
      while (diff < -Math.PI) diff += Math.PI * 2;
      this.yaw += diff * Math.min(1, dt * 6.5);
    }

    this.distance = THREE.MathUtils.damp(this.distance, this.targetDistance, 10, dt);

    // Dynamic FOV widening on sprint
    const desiredFov = isSprinting ? 65 : 58;
    if (Math.abs(this.currentFov - desiredFov) > 0.05) {
      this.currentFov = THREE.MathUtils.damp(this.currentFov, desiredFov, 7, dt);
      this.camera.fov = this.currentFov;
      this.camera.updateProjectionMatrix();
    }

    _lookTarget.set(playerPos.x, playerPos.y + 1.55, playerPos.z);
    if (lockTargetPos) {
      _lookTarget.lerp(
        new THREE.Vector3(lockTargetPos.x, lockTargetPos.y + 1.2, lockTargetPos.z),
        0.22,
      );
    }

    const horizDist = Math.cos(this.pitch) * this.distance;
    const vertOffset = Math.sin(this.pitch) * this.distance;
    _desiredPos.set(
      playerPos.x + Math.sin(this.yaw) * horizDist,
      playerPos.y + 1.6 + vertOffset,
      playerPos.z + Math.cos(this.yaw) * horizDist,
    );

    // Prevent camera from clipping below terrain
    const minGroundY = groundHeightAt(_desiredPos.x, _desiredPos.z) + 0.7;
    if (_desiredPos.y < minGroundY) {
      _desiredPos.y = minGroundY;
    }

    this.currentPos.x = THREE.MathUtils.damp(this.currentPos.x, _desiredPos.x, 14, dt);
    this.currentPos.y = THREE.MathUtils.damp(this.currentPos.y, _desiredPos.y, 14, dt);
    this.currentPos.z = THREE.MathUtils.damp(this.currentPos.z, _desiredPos.z, 14, dt);

    this.currentLook.x = THREE.MathUtils.damp(this.currentLook.x, _lookTarget.x, 16, dt);
    this.currentLook.y = THREE.MathUtils.damp(this.currentLook.y, _lookTarget.y, 16, dt);
    this.currentLook.z = THREE.MathUtils.damp(this.currentLook.z, _lookTarget.z, 16, dt);

    this.camera.position.copy(this.currentPos);

    if (this.shakeTrauma > 0.001) {
      const shake = this.shakeTrauma * this.shakeTrauma * 0.45;
      this.camera.position.x += (Math.random() - 0.5) * shake;
      this.camera.position.y += (Math.random() - 0.5) * shake;
      this.shakeTrauma = Math.max(0, this.shakeTrauma - dt * 2.4);
    }

    this.camera.lookAt(this.currentLook);
  }
}
