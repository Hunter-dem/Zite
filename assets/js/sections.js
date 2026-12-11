import { layers } from "./data.js";

const list = document.getElementById("layers");

layers.forEach((layer) => {
  const li = document.createElement("li");
  li.className = "layer";
  li.innerHTML = `
    <div>
      <h3>${layer.title}</h3>
      <p>${layer.text}</p>
    </div>
    <span class="layer-tag">${layer.tag}</span>
  `;
  list.append(li);
});
