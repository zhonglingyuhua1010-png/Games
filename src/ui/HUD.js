export class HUD {
  constructor() {
    this.hud = document.querySelector("#hud");
    this.startScreen = document.querySelector("#start-screen");
    this.pauseScreen = document.querySelector("#pause-screen");
    this.settingsScreen = document.querySelector("#settings-screen");
    this.fps = document.querySelector("#fps-value");
    this.minimap = document.querySelector("#minimap");
    this.context = this.minimap.getContext("2d");
    this.toast = document.querySelector("#toast");
    this.settingsOpen = false;
    this.settingsOrigin = "start";
    this.toastTimer = 0;
  }

  showGame() {
    this.startScreen.classList.add("hidden");
    this.pauseScreen.classList.add("hidden");
    this.settingsScreen.classList.add("hidden");
    this.hud.classList.remove("hidden");
    this.settingsOpen = false;
  }

  showPause() {
    this.hud.classList.add("hidden");
    this.pauseScreen.classList.remove("hidden");
  }

  showMenu() {
    this.hud.classList.add("hidden");
    this.pauseScreen.classList.add("hidden");
    this.startScreen.classList.remove("hidden");
  }

  showSettings(origin) {
    this.settingsOrigin = origin;
    this.settingsOpen = true;
    this.startScreen.classList.add("hidden");
    this.pauseScreen.classList.add("hidden");
    this.settingsScreen.classList.remove("hidden");
  }

  hideSettings() {
    this.settingsOpen = false;
    this.settingsScreen.classList.add("hidden");
    if (this.settingsOrigin === "pause") this.pauseScreen.classList.remove("hidden");
    else this.startScreen.classList.remove("hidden");
  }

  setFPS(value) { this.fps.textContent = String(value); }

  showToast(message) {
    this.toast.textContent = message;
    this.toast.classList.remove("hidden");
    window.clearTimeout(this.toastTimer);
    this.toastTimer = window.setTimeout(() => this.toast.classList.add("hidden"), 2200);
  }

  updateMinimap(position, yaw, mapData) {
    const ctx = this.context;
    const size = this.minimap.width;
    const scale = size / 110;
    ctx.clearRect(0, 0, size, size);
    ctx.fillStyle = "#8b9b76";
    ctx.fillRect(0, 0, size, size);
    ctx.save();
    ctx.translate(size / 2 - position.x * scale, size / 2 - position.z * scale);
    ctx.fillStyle = "#444b4c";
    for (const [, , width, depth] of mapData.roads) {
      ctx.fillRect(-width * scale / 2, -depth * scale / 2, width * scale, depth * scale);
    }
    ctx.fillStyle = "#d7c19a";
    for (const [x, z, width, depth] of mapData.blocks) {
      ctx.fillRect((x - width / 2) * scale, (z - depth / 2) * scale, width * scale, depth * scale);
    }
    ctx.fillStyle = "#315d4a";
    for (const { x, z } of mapData.palms) {
      ctx.beginPath();
      ctx.arc(x * scale, z * scale, 1.6, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();
    ctx.fillStyle = "#f4b64f";
    ctx.beginPath();
    ctx.arc(size / 2, size / 2, 5, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = "#fff6dc";
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(size / 2, size / 2);
    ctx.lineTo(size / 2 - Math.sin(yaw) * 12, size / 2 - Math.cos(yaw) * 12);
    ctx.stroke();
  }
}
