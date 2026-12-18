// ==UserScript==
// @name         SFL
// @namespace    http://tampermonkey.net/
// @version      3.1.0
// @description  SFL auto.
// @author       You
// @match        https://sunflower-land.com/play/*
// @icon         https://www.google.com/s2/favicons?sz=64&domain=sunflower-land.com
// @grant        none
// @updateURL    https://raw.githubusercontent.com/Thang4mat/js-auto/refs/heads/main/sfl.js
// @downloadURL  https://raw.githubusercontent.com/Thang4mat/js-auto/refs/heads/main/sfl.js
// ==/UserScript==

(function () {
  // ===== Guard: chỉ hoạt động trên đúng trang =====
  const ALLOWED_HOST = "sunflower-land.com";
  const ALLOWED_PATH = "/play/";
  // Chỉ 2 URL hợp lệ: /play/ (hash rỗng) và /play/#/. Mọi hash khác (vd /play/#/farm) và mọi query đều không hợp lệ.
  const ALLOWED_HASHES = ["", "#/"];
  const PAGE_CHECK_INTERVAL_MS = 500;

  // Trang là SPA: URL có thể đổi mà không tải lại trang, nên phải kiểm tra lại liên tục
  // thay vì chỉ kiểm tra 1 lần lúc script khởi động.
  function isAllowedPage() {
    return (
      location.hostname === ALLOWED_HOST &&
      location.pathname === ALLOWED_PATH &&
      location.search === "" &&
      ALLOWED_HASHES.includes(location.hash)
    );
  }

  // ===== Dữ liệu =====
  const SEEDS = [
    "https://sunflower-land.com/game-assets/crops/sunflower/plant.png",
    "https://sunflower-land.com/game-assets/crops/potato/plant.png",
    "https://sunflower-land.com/game-assets/crops/zucchini/plant.png",
    "https://sunflower-land.com/game-assets/crops/beetroot/plant.png",
    "https://sunflower-land.com/game-assets/crops/pepper/plant.png",
    "https://sunflower-land.com/game-assets/crops/cauliflower/plant.png",
    "https://sunflower-land.com/game-assets/crops/rhubarb/plant.png",
    "https://sunflower-land.com/game-assets/crops/pumpkin/plant.png",
    "https://sunflower-land.com/game-assets/crops/carrot/plant.png",
    "https://sunflower-land.com/game-assets/crops/yam/plant.png",
    "https://sunflower-land.com/game-assets/crops/cabbage/plant.png",
    "https://sunflower-land.com/game-assets/crops/brocolli/plant.png",
    "https://sunflower-land.com/game-assets/crops/soybean/plant.png",
    "https://sunflower-land.com/game-assets/crops/parsnip/plant.png",
    "https://sunflower-land.com/game-assets/crops/eggplant/plant.png",
    "https://sunflower-land.com/game-assets/crops/radish/plant.png",
    "https://sunflower-land.com/game-assets/crops/wheat/plant.png",
    "https://sunflower-land.com/game-assets/crops/corn/plant.png",
    "https://sunflower-land.com/game-assets/crops/onion/plant.png",
    "https://sunflower-land.com/game-assets/crops/turnip/plant.png",
    "https://sunflower-land.com/game-assets/crops/kale/plant.png",
    "https://sunflower-land.com/game-assets/crops/artichoke/plant.png",
    "https://sunflower-land.com/game-assets/crops/barley/plant.png",
    "https://sunflower-land.com/game-assets/crops/crystal_leaf/plant.png",
  ];
    const FERTILIZE = [
    "https://sunflower-land.com/game-assets/crops/sunflower/seedling.png",
    "https://sunflower-land.com/game-assets/crops/potato/seedling.png",
    "https://sunflower-land.com/game-assets/crops/zucchini/seedling.png",
    "https://sunflower-land.com/game-assets/crops/beetroot/seedling.png",
    "https://sunflower-land.com/game-assets/crops/pepper/seedling.png",
    "https://sunflower-land.com/game-assets/crops/cauliflower/seedling.png",
    "https://sunflower-land.com/game-assets/crops/rhubarb/seedling.png",
    "https://sunflower-land.com/game-assets/crops/pumpkin/seedling.png",
    "https://sunflower-land.com/game-assets/crops/carrot/seedling.png",
    "https://sunflower-land.com/game-assets/crops/yam/seedling.png",
    "https://sunflower-land.com/game-assets/crops/cabbage/seedling.png",
    "https://sunflower-land.com/game-assets/crops/brocolli/seedling.png",
    "https://sunflower-land.com/game-assets/crops/soybean/seedling.png",
    "https://sunflower-land.com/game-assets/crops/parsnip/seedling.png",
    "https://sunflower-land.com/game-assets/crops/eggplant/seedling.png",
    "https://sunflower-land.com/game-assets/crops/radish/seedling.png",
    "https://sunflower-land.com/game-assets/crops/wheat/seedling.png",
    "https://sunflower-land.com/game-assets/crops/corn/seedling.png",
    "https://sunflower-land.com/game-assets/crops/onion/seedling.png",
    "https://sunflower-land.com/game-assets/crops/turnip/seedling.png",
    "https://sunflower-land.com/game-assets/crops/kale/seedling.png",
    "https://sunflower-land.com/game-assets/crops/artichoke/seedling.png",
    "https://sunflower-land.com/game-assets/crops/barley/seedling.png",
    "https://sunflower-land.com/game-assets/crops/crystal_leaf/seedling.png",
  ];
  // Cây ở giai đoạn "almost" cũng cần bón phân: suy ra từ danh sách seedling (cùng tên cây).
  const FERTILIZE_ALMOST = FERTILIZE.map((url) => url.replace("/seedling.png", "/almost.png"));
  const FERTILIZE_HALFWAY = FERTILIZE.map((url) => url.replace("/seedling.png", "/halfway.png"));
  // ===== Truy cập engine game (Phaser) =====
  // Game không lộ global: hook 1 lần SceneManager.prototype.update để lấy this.game, rồi trả lại hàm gốc.
  // Tên class bị minify và đổi mỗi bản build; chỉ dựa vào tên property (renderers, plots, nodes, rendererKey, affordance, plotAffordance).
  // Key scene do nextSceneKey("farm") sinh, số đếm tăng mỗi lần mount (farm#1, farm#2...), nên không so key cứng.
  const FARM_SCENE_KEY_PATTERN = /^farm#\d+$/;
  const GAME_CAPTURE_TIMEOUT_MS = 2000;

  function captureGame() {
    return new Promise((resolve, reject) => {
      if (!window.Phaser) throw new Error("window.Phaser không tồn tại.");
      const proto = window.Phaser.Scenes.SceneManager.prototype;
      const original = proto.update;
      const timer = setTimeout(() => {
        proto.update = original;
        reject(new Error("Không bắt được game: SceneManager.update không chạy (tab bị ẩn?)."));
      }, GAME_CAPTURE_TIMEOUT_MS);
      proto.update = function (...args) {
        proto.update = original;
        clearTimeout(timer);
        resolve(this.game);
        return original.apply(this, args);
      };
    });
  }

  async function getFarmScene() {
    const game = await captureGame();
    const activeScenes = game.scene.getScenes(true);
    const farmScenes = activeScenes.filter((scene) => FARM_SCENE_KEY_PATTERN.test(scene.sys.settings.key));
    if (farmScenes.length !== 1) {
      const keys = activeScenes.map((scene) => scene.sys.settings.key);
      throw new Error(`Cần đúng 1 scene farm#N đang active, thấy ${farmScenes.length} (scene active: ${JSON.stringify(keys)}).`);
    }
    const [scene] = farmScenes;
    if (!Array.isArray(scene.renderers)) throw new Error("scene.renderers không phải mảng.");
    return scene;
  }

  function findRenderers(scene, predicate, description) {
    const found = scene.renderers.filter(predicate);
    if (found.length === 0) throw new Error(`Không tìm thấy renderer: ${description}.`);
    return found;
  }

  // Tài nguyên (tree, stone, iron, gold, fruitPatch...): chỉ lấy node sẵn sàng bấm (affordance "pointer").
  // "default" = đang hồi, "not-allowed" = thiếu tool.
  function collectNodes(scene, rendererKey) {
    return findRenderers(scene, (r) => r.rendererKey === rendererKey, `rendererKey ${rendererKey}`).flatMap((r) =>
      [...r.nodes]
        .filter(([id]) => r.affordance(id) === "pointer")
        .map(([id, node]) => ({ id, zone: node.zone }))
    );
  }

  function findCropRenderer(scene) {
    return findRenderers(scene, (r) => r.plots instanceof Map && typeof r.plotAffordance === "function", "plots")[0];
  }

  // Phần đường dẫn sau "/crops/" của texture key (vd "potato/plant.png"), cùng dạng với cropPath(url) của dữ liệu ảnh.
  const cropPath = (url) => url.split("/crops/")[1];
  const RIPE_TEXTURES = new Set(SEEDS.map(cropPath));
  const FERTILIZE_TEXTURES = new Set([...FERTILIZE, ...FERTILIZE_ALMOST, ...FERTILIZE_HALFWAY].map(cropPath));
  const plotTexture = (plot) => cropPath(plot.art.texture.key);

  // Ô đất: chỉ lấy ô đã mở khóa (drawnFrom.fertile) và sẵn sàng bấm (plotAffordance "pointer"), rồi lọc thêm theo isWanted.
  // plotAffordance "pointer" cho cả đất trống và cây chín (mọi item chọn), và cho cây đang mọc khi item chọn là compost chưa bón.
  function collectPlots(scene, isWanted) {
    const renderer = findCropRenderer(scene);
    return [...renderer.plots]
      .filter(([id, plot]) => plot.drawnFrom.fertile && renderer.plotAffordance(id) === "pointer" && isWanted(plot))
      .map(([id, plot]) => ({ id, zone: plot.zone, empty: !plot.growing }));
  }

  // Đất trống hoặc cây đã chín (không gồm cây đang mọc, kể cả khi đang chọn compost).
  // Ô chín cần 2 click (1 thu hoạch, 2 trồng lại); đất trống chỉ cần 1 (click thứ 2 không còn việc gì để làm).
  function collectCrops(scene) {
    return collectPlots(scene, (plot) => !plot.growing || RIPE_TEXTURES.has(plotTexture(plot))).map((target) => ({
      ...target,
      clicks: target.empty ? 1 : 2,
    }));
  }

  // Item đang chọn ở hotbar (tên item, vd "Pickaxe") và còn trong inventory không.
  function selectedItem(scene) {
    return findCropRenderer(scene).bridge.ui.get().selectedItem;
  }
  function hasStock(scene, item) {
    const inventory = findCropRenderer(scene).bridge.select((state) => state.context.state.inventory);
    return inventory[item]?.gt(0) ?? false;
  }

  // ===== Danh sách chỉ click khi bấm nút thủ công =====
  // Thêm nhóm mới: thêm 1 object vào mảng này, mọi logic/nút bên dưới tự chạy theo.
  // { key, color, collect(scene) -> [{ id, zone, empty?, clicks? }], clicks?, stopWhen?(scene, target) }
  // clicks = số lần click liên tiếp trên mỗi mục tiêu (mặc định 1, cách nhau 10-20ms); target.clicks (nếu có) ưu tiên hơn group.clicks.
  // stopWhen đúng -> break cả nhóm, kiểm tra ngay trước mỗi mục tiêu.
  const MANUAL_GROUPS = [
    { key: "ROCK", color: "#313131", collect: (scene) => collectNodes(scene, "stone") },
    { key: "GOLD", color: "#ffbf00", collect: (scene) => collectNodes(scene, "gold") },
    { key: "IRON", color: "#a9a9a9", collect: (scene) => collectNodes(scene, "iron") },
    { key: "FRUIT", color: "#ee4b2b", collect: (scene) => collectNodes(scene, "fruitPatch") },
    { key: "TREES", color: "#a52a2a", clicks: 3, collect: (scene) => collectNodes(scene, "tree") }, // mỗi cây 3 click
    {
      key: "FERTILIZE",
      color: "#FFBF00",
      // Cây đang mọc (seedling/halfway/almost); plotAffordance "pointer" chỉ khi item chọn là compost và ô chưa bón.
      collect: (scene) => collectPlots(scene, (plot) => FERTILIZE_TEXTURES.has(plotTexture(plot))),
    },
    {
      key: "CROPS",
      color: "#16a34a",
      collect: collectCrops, // số click theo từng ô (ô chín 2, đất trống 1)
      // Dừng cả nhóm khi gặp ô đất trống mà item đang chọn đã hết trong inventory.
      stopWhen: (scene, target) => target.empty && !hasStock(scene, selectedItem(scene)),
    },

    // Thêm nhóm mới tại đây.
  ];


  const CLOSE_DIV_CLASS = "mb-1 w-full flex justify-center";
  const CLOSE_DIV_TEXT = "Close";
  const CONTAINER_SELECTOR = "div.w-full.h-full.relative";
 
  // Khoảng delay giữa mỗi click.
  const CLICK_DELAY_MIN_MS = 10;
  const CLICK_DELAY_MAX_MS = 20;
 
  function isMatchCloseDiv(el) {
    return (
      el.tagName === "DIV" &&
      el.className === CLOSE_DIV_CLASS &&
      el.textContent.trim() === CLOSE_DIV_TEXT
    );
  }
 
  function isMatch(el) {
    return isMatchCloseDiv(el);
  }
 
  function getContainer() {
    return document.querySelector(CONTAINER_SELECTOR) || document;
  }
 
  function randomDelay(minMs = CLICK_DELAY_MIN_MS, maxMs = CLICK_DELAY_MAX_MS) {
    return minMs + Math.random() * (maxMs - minMs);
  }
 
  function sleep(ms) {
    return new Promise((resolve) => setTimeout(resolve, ms));
  }
 
  function logClick(prefix, el) {
    console.log(prefix, el.tagName === "IMG" ? el.getAttribute("src")?.slice(0, 40) : el.textContent.trim());
  }
 
  // Quét live DOM, trả về TOÀN BỘ phần tử đang khớp tại thời điểm gọi.
  // Không đánh dấu, không khóa node nào (tránh bỏ sót do trạng thái trung gian).
  function findAllMatches() {
    return [...getContainer().querySelectorAll("div")].filter(isMatch);
  }
 
  // ===== Vòng auto-click liên tục (Close div) =====
  let autoBusy = false;
  let autoPendingRerun = false;
 
  async function runAutoCycle() {
    if (!isAllowedPage()) return;
    if (autoBusy) {
      // Có mutation xảy ra trong lúc đang chạy -> không bỏ qua,
      // mà đánh dấu để chạy thêm 1 vòng quét nữa ngay sau khi vòng hiện tại xong.
      autoPendingRerun = true;
      return;
    }
    autoBusy = true;
    do {
      autoPendingRerun = false;
      for (const el of findAllMatches()) {
        if (!el.isConnected) continue;
        el.click();
        logClick("Đã click (auto):", el);
        await sleep(randomDelay());
      }
    } while (autoPendingRerun); // có mutation mới xảy ra trong lúc xử lý -> quét lại ngay
    autoBusy = false;
  }
 
  runAutoCycle();
 
  const observer = new MutationObserver(() => runAutoCycle());
  observer.observe(getContainer(), {
    childList: true,
    subtree: true,
    attributes: true,
    attributeFilter: ["class", "src"],
    characterData: true,
  });
 
  // ===== Click thủ công dùng chung cho mọi nhóm trong MANUAL_GROUPS =====
  function setButtonState(btn, running, label) {
    if (!btn) return;
    btn.textContent = running ? "Đang click..." : label;
    btn.disabled = running;
    btn.style.opacity = running ? "0.6" : "1";
  }
 
  // Khóa chung: tại 1 thời điểm chỉ có 1 nhóm được chạy, các nút còn lại bị vô hiệu hóa.
  let runningGroup = null;
 
  function setOtherButtonsLocked(locked) {
    MANUAL_GROUPS.forEach((g) => {
      if (g === runningGroup) return;
      g.button.disabled = locked;
      g.button.style.opacity = locked ? "0.4" : "1";
    });
  }

  // Mỗi lần emit pointerdown + pointerup trên zone = 1 click, đi qua makeClickable của game
  // (giữ guard visiting/landscaping). Điều kiện trong core/clickable.ts: cùng downTime, button 0, getDistance() nhỏ, camera không pan.
  function clickZone(scene, zone) {
    // Cảm ứng: sau pinch hoặc chạm dừng đà trượt, isPanning của camera còn true tới lần chạm kế, game sẽ bỏ qua click.
    scene.farmCamera.resetPress();
    const pointer = { downTime: performance.now(), button: 0, wasTouch: false, isDown: false, getDistance: () => 0 };
    zone.emit("pointerdown", pointer);
    zone.emit("pointerup", pointer);
  }

  // Click nhiều lần = N lần click liên tiếp cách nhau 10-20ms (game cần vài ms xử lý click trước).
  async function multiClick(scene, zone, times) {
    for (let i = 0; i < times; i++) {
      if (i > 0) await sleep(randomDelay());
      clickZone(scene, zone);
    }
  }

  async function runManualClick(group) {
    if (runningGroup) {
      console.log(`${group.key}: đang chạy ${runningGroup.key}, bỏ qua lần bấm này.`);
      return;
    }
    runningGroup = group;
    setButtonState(group.button, true, group.key);
    setOtherButtonsLocked(true);

    try {
      const scene = await getFarmScene();
      const targets = group.collect(scene);
      console.log(`${group.key}: ${targets.length} mục tiêu sẵn sàng.`);
      for (const target of targets) {
        // Kiểm tra tại thời điểm click vì hạt cạn dần trong lúc chạy.
        if (group.stopWhen?.(scene, target)) {
          console.log(`${group.key}: stopWhen thỏa, dừng.`);
          break;
        }
        const times = target.clicks ?? group.clicks ?? 1;
        await multiClick(scene, target.zone, times);
        console.log(`Đã click x${times} (${group.key}):`, target.id);
        await sleep(randomDelay());
      }
    } finally {
      // Luôn nhả khóa kể cả khi có lỗi giữa chừng, tránh kẹt vĩnh viễn mọi nút.
      setOtherButtonsLocked(false);
      setButtonState(group.button, false, group.key);
      runningGroup = null;
    }
  }
 
  // ===== Menu kéo thả (dùng chung cho Menu và Auto) =====
  // Mỗi menu: container (fixed, neo left/bottom) chứa nút chính + panel (absolute, ẩn mặc định).
  // Kéo nút chính để di chuyển, vị trí lưu localStorage theo positionKey.
  // onTap(togglePanel): việc nút chính làm khi được bấm (không phải kéo).
  const DRAG_THRESHOLD_PX = 5; // di chuyển dưới ngưỡng này vẫn tính là bấm
  const PANEL_GAP_PX = 12;

  function createDraggableMenu({ label, color, positionKey, defaultPosition, onTap }) {
    // container: điểm neo duy nhất của nút chính + panel; kéo container thì cả hai di chuyển theo.
    const container = document.createElement("div");
    Object.assign(container.style, {
      position: "fixed",
      zIndex: "2147483647",
    });
    document.body.appendChild(container);

    const panel = document.createElement("div");
    Object.assign(panel.style, {
      position: "absolute",
      left: "0px",
      display: "none", // ẩn mặc định, nút chính sẽ bật/tắt
      flexDirection: "column",
      gap: "8px",
    });
    container.appendChild(panel);

    function makeChildButton(childLabel, childColor) {
      const btn = document.createElement("button");
      btn.textContent = childLabel;
      Object.assign(btn.style, {
        padding: "10px 16px",
        background: childColor,
        color: "#fff",
        border: "none",
        borderRadius: "8px",
        fontSize: "14px",
        fontFamily: "sans-serif",
        cursor: "pointer",
        boxShadow: "0 2px 8px rgba(0,0,0,0.3)",
      });
      panel.appendChild(btn);
      return btn;
    }

    const masterButton = document.createElement("button");
    masterButton.textContent = label;
    Object.assign(masterButton.style, {
      touchAction: "none", // để trình duyệt không cuộn trang khi đang kéo nút
      padding: "10px 16px",
      background: color,
      color: "#fff",
      border: "none",
      borderRadius: "8px",
      fontSize: "14px",
      fontFamily: "sans-serif",
      cursor: "pointer",
      boxShadow: "0 2px 8px rgba(0,0,0,0.3)",
    });
    container.appendChild(masterButton);

    let position;
    let dragStart = null;
    let dragged = false;

    function clampPosition(pos) {
      return {
        left: Math.min(Math.max(pos.left, 0), window.innerWidth - masterButton.offsetWidth),
        bottom: Math.min(Math.max(pos.bottom, 0), window.innerHeight - masterButton.offsetHeight),
      };
    }

    function applyPosition(pos) {
      position = clampPosition(pos);
      container.style.left = `${position.left}px`;
      container.style.bottom = `${position.bottom}px`;
      // Nút ở nửa trên màn hình thì mở panel xuống dưới, ngược lại mở lên trên.
      const opensDown = position.bottom + masterButton.offsetHeight / 2 > window.innerHeight / 2;
      Object.assign(panel.style, opensDown
        ? { top: "100%", bottom: "auto", marginTop: `${PANEL_GAP_PX}px`, marginBottom: "0px" }
        : { top: "auto", bottom: "100%", marginTop: "0px", marginBottom: `${PANEL_GAP_PX}px` });
    }

    function endDrag() {
      if (!dragStart) return;
      dragStart = null;
      if (dragged) localStorage.setItem(positionKey, JSON.stringify(position));
    }

    masterButton.addEventListener("pointerdown", (e) => {
      if (e.button !== 0) return;
      dragged = false;
      dragStart = { x: e.clientX, y: e.clientY, left: position.left, bottom: position.bottom };
      masterButton.setPointerCapture(e.pointerId);
    });
    masterButton.addEventListener("pointermove", (e) => {
      if (!dragStart) return;
      const dx = e.clientX - dragStart.x;
      const dy = e.clientY - dragStart.y;
      if (!dragged && Math.hypot(dx, dy) < DRAG_THRESHOLD_PX) return;
      dragged = true;
      applyPosition({ left: dragStart.left + dx, bottom: dragStart.bottom - dy });
    });
    masterButton.addEventListener("pointerup", endDrag);
    masterButton.addEventListener("pointercancel", endDrag);
    window.addEventListener("resize", () => applyPosition(position));

    function togglePanel() {
      panel.style.display = panel.style.display === "none" ? "flex" : "none";
    }

    masterButton.addEventListener("click", () => {
      if (dragged) { // click sinh ra sau khi nhả chuột lúc kéo: bỏ qua, không gọi onTap
        dragged = false;
        return;
      }
      onTap(togglePanel);
    });

    const savedPosition = localStorage.getItem(positionKey);
    applyPosition(savedPosition === null ? defaultPosition : JSON.parse(savedPosition));

    return { masterButton, panel, makeChildButton };
  }

  // ===== Menu: các nút click thủ công =====
  const menu = createDraggableMenu({
    label: "Menu",
    color: "#111827",
    positionKey: "sfl.menuPosition",
    defaultPosition: { left: 20, bottom: 300 },
    onTap: (togglePanel) => togglePanel(),
  });

  // Tự tạo 1 nút cho mỗi nhóm trong MANUAL_GROUPS, gắn vào panel
  MANUAL_GROUPS.forEach((group) => {
    group.button = menu.makeChildButton(group.key, group.color);
    group.button.addEventListener("click", () => runManualClick(group));
  });

  // ===== Auto trồng và thu hoạch =====
  // Thêm cây mới: thêm 1 object vào AUTO_CROPS (seed = tên item hạt trong game, đúng như hotbar chọn: bridge.ui.get().selectedItem).
  // Điều kiện chạy: item đang chọn ở hotbar đúng là hạt của cây và còn hạt trong inventory (assertAutoReady, không thỏa thì throw).
  // Mỗi lượt = 1 lần runManualClick (collectCrops như nhóm CROPS): thu hoạch MỌI ô đã chín (kể cả cây khác cây đã chọn),
  // trồng lại cây đã chọn ở click 2, và trồng cả ô đất trống (1 click). Cây đang mọc không bị đụng tới.
  // Lượt kế tiếp do polling trạng thái ô, không phụ thuộc thời gian chờ của cây.
  // Auto tự dừng (nút về Auto, lý do ở console) khi game mở modal hoặc prompt chest reward ngay trong lúc click
  // (hạt trái mùa -> seasonalSeed, ô dính weather -> weatherPlot, chest), hoặc khi game đang tắt input (modal / route đang mở):
  // emit vào zone bỏ qua cờ input của game nên script phải tự tôn trọng.
  const AUTO_CROPS = [
    { key: "SUNFLOWER", color: "#eab308", seed: "Sunflower Seed" },
    { key: "POTATO", color: "#a16207", seed: "Potato Seed" },
    { key: "RHUBARB", color: "#be123c", seed: "Rhubarb Seed" },
    { key: "ZUCCHINI", color: "#15803d", seed: "Zucchini Seed" },
    { key: "PUMPKIN", color: "#c2410c", seed: "Pumpkin Seed" },
    { key: "CARROT", color: "#f97316", seed: "Carrot Seed" },
    { key: "YAM", color: "#7c3aed", seed: "Yam Seed" },
  ];
  const AUTO_POLL_MS = 1000; // chu kỳ quét ô chín / ô trống (đồng hồ game cũng chạy 1 lần/giây)
  const AUTO_MASTER_COLOR = "#0f766e";
  const AUTO_STOP_COLOR = "#dc2626";

  // Cây đang auto, null = không chạy. Stop = đặt về null; lượt đang chạy tự dừng ở lần kiểm tra kế tiếp (stopWhen).
  let runningAuto = null;
  let autoTimer = null;

  // Throw nếu không đủ điều kiện: đúng trang, game đang nhận input, item đang chọn là hạt của cây này và còn hạt.
  function assertAutoReady(auto, scene) {
    if (!isAllowedPage()) throw new Error(`AUTO ${auto.key}: sai trang.`);
    if (!scene.game.input.enabled) throw new Error(`AUTO ${auto.key}: game đang tắt input (modal hoặc route đang mở).`);
    const item = selectedItem(scene);
    if (item !== auto.seed) {
      throw new Error(`AUTO ${auto.key}: item đang chọn là ${JSON.stringify(item)}, cần ${JSON.stringify(auto.seed)}.`);
    }
    if (!hasStock(scene, item)) throw new Error(`AUTO ${auto.key}: hết hạt.`);
  }

  function setAutoMasterRunning(running) {
    autoMenu.masterButton.textContent = running ? "Stop" : "Auto";
    autoMenu.masterButton.style.background = running ? AUTO_STOP_COLOR : AUTO_MASTER_COLOR;
  }

  function stopAuto() {
    clearTimeout(autoTimer);
    runningAuto = null;
    setAutoMasterRunning(false);
  }

  // Gọi từ listener của game (đồng bộ, ngay trong zone.emit): không được throw vì sẽ làm hỏng vòng gọi listener của game,
  // nên chỉ log lý do rồi dừng. stopAuto đặt runningAuto = null, stopWhen của nhóm break ở mục tiêu kế tiếp.
  function blockAuto(auto, reason) {
    if (runningAuto !== auto) return;
    console.error(`AUTO ${auto.key}: dừng, ${reason}.`);
    stopAuto();
  }

  // Chỉ lắng nghe trong lúc chạy 1 lượt click: modal / prompt chest do chính click của Auto mở ra thì đến đồng bộ,
  // còn modal mở giữa 2 lượt sẽ bị assertAutoReady bắt ở tick kế tiếp (cờ input của game). Trả về hàm hủy đăng ký.
  function watchBlockers(auto, scene) {
    const { bridge } = findCropRenderer(scene);
    const unsubscribes = [
      bridge.farmModal.subscribe((request) => blockAuto(auto, `game mở modal ${JSON.stringify(request.name)}`)),
      bridge.chestReward.subscribe((reward) => {
        if (reward) blockAuto(auto, "game mở prompt chest reward");
      }),
    ];
    return () => unsubscribes.forEach((unsubscribe) => unsubscribe());
  }

  // Mỗi tick: kiểm tra điều kiện, chạy 1 lượt nếu có ô chín / đất trống, rồi mới hẹn tick kế tiếp
  // (setTimeout nối tiếp nên các lượt không bao giờ chồng nhau). Lỗi: dừng auto rồi throw tiếp.
  async function autoTick(auto) {
    try {
      const scene = await getFarmScene();
      if (runningAuto !== auto) return; // người dùng bấm Stop trong lúc chờ game
      assertAutoReady(auto, scene);
      // Đang chạy nhóm khác (thủ công) thì bỏ qua tick này, tick sau thử lại.
      if (!runningGroup && collectCrops(scene).length > 0) {
        const unwatch = watchBlockers(auto, scene);
        try {
          await runManualClick(auto.group);
        } finally {
          unwatch();
        }
      }
    } catch (error) {
      stopAuto();
      throw error;
    }
    if (runningAuto !== auto) return; // người dùng bấm Stop giữa lượt
    autoTimer = setTimeout(() => autoTick(auto), AUTO_POLL_MS);
  }

  async function startAuto(auto) {
    if (runningGroup) {
      console.log(`AUTO ${auto.key}: đang chạy ${runningGroup.key}, bỏ qua lần bấm này.`);
      return;
    }
    runningAuto = auto;
    autoMenu.panel.style.display = "none"; // đóng panel: chỉ còn nút Stop, nên các nút cây không bấm được khi đang chạy
    setAutoMasterRunning(true);
    await autoTick(auto);
  }

  const autoMenu = createDraggableMenu({
    label: "Auto",
    color: AUTO_MASTER_COLOR,
    positionKey: "sfl.autoPosition",
    defaultPosition: { left: 120, bottom: 300 },
    onTap: (togglePanel) => {
      if (runningAuto) {
        console.log(`AUTO ${runningAuto.key}: người dùng bấm Stop.`);
        stopAuto();
      } else {
        togglePanel();
      }
    },
  });

  AUTO_CROPS.forEach((auto) => {
    // Nhóm cho runManualClick, cùng mục tiêu với nhóm CROPS (không có button: nút cây do Auto quản lý).
    auto.group = {
      key: `AUTO_${auto.key}`,
      collect: collectCrops, // số click theo từng ô (ô chín 2, đất trống 1), giống nhóm CROPS
      stopWhen: (scene) => {
        if (runningAuto !== auto) return true; // đã bấm Stop
        assertAutoReady(auto, scene); // hết hạt / đổi item / sai trang -> throw
        return false;
      },
    };
    auto.button = autoMenu.makeChildButton(auto.key, auto.color);
    auto.button.addEventListener("click", () => startAuto(auto));
  });

  // ===== Ẩn toàn bộ nút khi không đúng ALLOWED_HOST / ALLOWED_PATH =====
  function syncButtonsVisibility() {
    const allowed = isAllowedPage();
    [menu, autoMenu].forEach(({ masterButton, panel }) => {
      masterButton.style.display = allowed ? "" : "none";
      if (!allowed) panel.style.display = "none";
    });
  }

  syncButtonsVisibility();
  setInterval(syncButtonsVisibility, PAGE_CHECK_INTERVAL_MS);
})();
