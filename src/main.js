import { Game } from "./game/Game.js";
import { HUD } from "./ui/HUD.js";

const canvas = document.querySelector("#game-canvas");
const hud = new HUD();
const game = new Game(canvas, hud);

document.querySelector("#start-button").addEventListener("click", () => game.start());
document.querySelector("#resume-button").addEventListener("click", () => game.resume());
document.querySelector("#settings-button").addEventListener("click", () => hud.showSettings("start"));
document.querySelector("#pause-settings-button").addEventListener("click", () => hud.showSettings("pause"));
document.querySelector("#settings-back-button").addEventListener("click", () => hud.hideSettings());
document.querySelector("#quit-button").addEventListener("click", () => game.returnToMenu());

document.querySelector("#sensitivity").addEventListener("input", (event) => {
  const value = Number(event.target.value);
  document.querySelector("#sensitivity-value").value = value.toFixed(2);
  game.setSensitivity(value);
});
document.querySelector("#camera-distance").addEventListener("input", (event) => {
  const value = Number(event.target.value);
  document.querySelector("#camera-distance-value").value = String(value);
  game.setCameraDistance(value);
});
document.querySelector("#frame-rate").addEventListener("change", (event) => {
  game.setFrameLimit(event.target.value);
});

game.initialize();
