// ==UserScript==
// @name         SFL
// @namespace    http://tampermonkey.net/
// @version      2.7.1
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
    "https://sunflower-land.com/game-assets/crops/soil2.png",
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
  // Ô đất trống và ảnh hạt trong hotbar (seed.png suy ra từ plant.png của SEEDS, bỏ soil2.png).
  const EMPTY_SOIL = "https://sunflower-land.com/game-assets/crops/soil2.png";
  const SEED_SLOT_SRCS = new Set(
    SEEDS.filter((url) => url !== EMPTY_SOIL).map((url) => url.replace("/plant.png", "/seed.png"))
  );
  // Slot đầu của hotbar; badge số lượng hạt nằm trong div.absolute.z-10 của slot.
  const FIRST_HOTBAR_SLOT_SELECTOR = "div.flex.flex-col.items-center > div.relative:first-child";
  const SEED_COUNT_BADGE_SELECTOR = "div.absolute.z-10";
  const FERTILIZED = [
    "data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAoAAAANCAMAAACn6Q83AAAABGdBTUEAALGOfPtRkwAAACFQTFRFAAAAwMvcWmmIGBQl////JlxCY8dNJitEeMVop/+Ukv96pgoFnAAAAAt0Uk5TAP////////////99dn3VAAAAOElEQVQImVXMMQ4AMAgCQBck8f8PLqIdZLoEQoRCxoaZ/Koat8Yjm7URgQZwqFPXvGc9cX2ptZcPwv4Cs0IVRlAAAAAASUVORK5CYII=",
  ];
  // Slot đầu hotbar đang chứa ảnh hạt (của bất kỳ cây nào); undefined nếu không có.
  function findSeedSlot() {
    return [...document.querySelectorAll(FIRST_HOTBAR_SLOT_SELECTOR)].find((slot) =>
      [...slot.querySelectorAll("img")].some((el) => SEED_SLOT_SRCS.has(el.getAttribute("src")))
    );
  }
  // Điều kiện dừng của nhóm CROPS: ô đất trống (soil2.png) + slot hạt đầu hotbar còn hiển thị hạt
  // nhưng không còn badge số lượng (hết hạt). Slot đầu không chứa hạt -> không dừng.
  function isEmptySoilWithoutSeeds(img) {
    if (img.getAttribute("src") !== EMPTY_SOIL) return false;
    const seedSlot = findSeedSlot();
    if (!seedSlot) return false;
    return seedSlot.querySelector(SEED_COUNT_BADGE_SELECTOR) === null;
  }

  // ===== Danh sách chỉ click khi bấm nút thủ công =====
  // Thêm nhóm mới: thêm 1 dòng vào mảng này, mọi logic/nút bên dưới tự chạy theo.
  const MANUAL_GROUPS = [
    {
      key: "ROCK",
      color: "#313131",
      srcs: ["https://sunflower-land.com/game-assets/resources/stone_small.png"],
      filter: (img) => isResourceClickable(img, 1),
    },
    {
      key: "GOLD",
      color: "#ffbf00",
      srcs: ["https://sunflower-land.com/game-assets/resources/gold_small.png"],
      filter: (img) => isResourceClickable(img, 2), // GOLD: ảnh nằm trong div.relative, div này nằm trong div.cursor-pointer
    },
    {
      key: "IRON",
      color: "#a9a9a9",
      srcs: ["https://sunflower-land.com/game-assets/resources/iron_small.png"],
      filter: (img) => isResourceClickable(img, 1), // IRON: ảnh nằm trực tiếp trong div.cursor-pointer
    },
    {
      key: "FRUIT",
      color: "#ee4b2b",
      srcs: ["https://sunflower-land.com/game-assets/fruit/bush_shrub.png",
            "https://sunflower-land.com/game-assets/fruit/dead_tree.webp",
            "data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAB8AAAAjCAYAAABsFtHvAAAAAXNSR0IArs4c6QAAA2dJREFUWIWtlkFLG1EQx/8r0aWQQlpIFSFqpHoytPWSFpoUhFbxVHr20K/QS3vxC1gPXj1LPoM0HgImhSQ9BMJ6CElxg7mkXVpDFUpUmh7WeTv79u1uog4Esu/tzO8/82ZeosHHsltrA/5c/PRF83v3phbxgy5kxwEAaSzbG1sYBImQxZIFiXZtZLfWBgTtmedifTWZBQBUUUOreOkJuLixMkitDxBLRoXYKmoAgFbx0leEJgewOjriiT5iySgAO/O8WcRqMou8WQQAWB1dBFvcWBlMpSaEDxcNQKxxHxfcD8yNApB1jQsAwFRqAgAQT/RhdXQsZMdd2ZMf7XMBY6Tc2NcQT/Q9JVc9cygZAQhKVYslo2I9nui7eiPCg1kdiJdkoCpruQJWR4fVsc+4hSrz1kVcbqLsQVmRo9XRBeysfSX27s9FXH4EkY9PblblGNBRbGTTYi1vFgWcg7kAajwCU/X8pmVMBU6tD8Sc582iAMuZqp75e7Fk1DUlVBU6d995VammNWPfWzCetd+4ymPnmXNypszJmQug8nMgz5aPFz/3VvHSJdBzvZJTz3QcedaA3eG2UAfMIfZ3uhccv3jCPZIRytruVHcWqnHjYyZDe+a5c0zJGhNAcCd+17hwNxy/aGQogevTbdSn2+LcSWAay57mIogsngR5up1A/ENBGtuz0J8/BAA03v1xCaiihipqiCWjgQK4ueDy5dI1LsSnsT0LlA30K7+hf3gFAMoKUAL8uZkraPwm7BoXaOYK2pi8yaHNXEFr5gpafboNAA6YRFxXgarTM8+VvwOcQXEBdrc3cwUN19csbbqsbHgjvkihXjnEE2MOgO7pF1uUk5Qc1zVqSiiAe5+Ptb8fMVBl7YXRGeuefdk8DTeK9XcOsVmZxOnBSUbVVLzEKhvqT2H80eOXAHDy/l+Jr/96+hYAsLNbxl7Dyjx4M1Oipg0DA4o/kCoo2WZlEq+fTToL1WPX+6cHJxlgpnTV6+Ps249MSE7+cBk8rNkCnBjWz+9f/d5VnnkQeCk9P5KYoFiezMMyPqoeewQspeeB3XJpr2GFljoQPowdSWcdZn7lv9Wo3dZGggeVddSSA4o5v2mXh5mq7MpL4K4F+I2b7w10VwKC5jzw+rutgCBwKPymIsKgI8GHFTEslOw/cNcyyfgTT8gAAAAASUVORK5CYII=",
            "data:image/webp;base64,UklGRi4BAABXRUJQVlA4TCIBAAAvEUAHEF9gJAASXkAk2bzgawe4gEneMBTZxv+4uhoFtBVAFsJRG0lqgy+CIaVBuiY1ikWQbVOx0R/sAYD/f0ZW5rOLTjOlNCP63IZc2y6Ao+1/2ub3+ME1W8p+/uVOeACD5MJEkuID2LpAmcl2aMuoW5TpeHXvENH/CQDAbDSGRfqP1HZoI2QQve08hdCsbA2VjbBQ7G3IbaCnNBdvQ9y3hkIV6tlvPw9Lobn0v3477UhybZ+fdSaecyHT+7P691eUGYeoPq/4UXczVOy8K/SVn3NdZrw49cNcsXJbciDn9cQDs4EwryaeMxtAyD6vtgFg1Zx38XfPDPyGUJoVC0BATM6TBRAZJogQEBmzS2QFRCOz0kQjIrJAzUDQYAEIiMgCAA==",
            "data:image/webp;base64,UklGRi4BAABXRUJQVlA4TCIBAAAvEUAHEF9gJJKUV5/g5zUKh0NTi86UoIaaSLaan9pExgAVHtBKhSIEKW0kBTpehcOhUfRfFiWcEAgkgW2/WADAbUuZQ13NNCtsvNv0l/Ra/8JzAMfZ/vTNZwXH/y9JO/Nu6efAWMn+FVbDRYJlhgMwTOgrRL2fDxHRfwFBEWsAcA1FOvUBQLOOrqYZNrFbDIPUbJTJ55EYaBZ+PDA1rC04GTt5wOH/0EqUk/bh+x7bZFx7bSGToTOpdulleRSs6x++u9cjezPaPHznwwczfti8XLhba9NRG0E2g8RZWycTxnvOAJZlebRdA3Qwr0c1ANCbhw8AgLV83y7s5NwsaJdXFYCK2K2SAogy94hQEeXcJVIV0VdeLdEXESlQGVAVFMoVAA==",
            "https://sunflower-land.com/game-assets/fruit/orange/orange_tree.png",
            "https://sunflower-land.com/game-assets/fruit/apple/apple_tree.png",
            "https://sunflower-land.com/game-assets/fruit/blueberry/blueberry_bush.png",]
    },
    {
      key: "TREES",
      color: "#a52a2a",
      srcs: ["https://sunflower-land.com/game-assets/resources/tree/Desert/summer_desert_tree.webp",
            "https://sunflower-land.com/game-assets/resources/tree/Desert/autumn_desert_tree.webp",
            "https://sunflower-land.com/game-assets/resources/tree/Desert/winter_desert_tree.webp",
            "https://sunflower-land.com/game-assets/resources/tree/Desert/spring_desert_tree.webp",],
      clicks: 3, // mỗi ảnh được click 3 lần liên tiếp
      targetSelector: "div.cursor-pointer", // sau click đầu game thay img bằng spritesheet, nên click div bao quanh (không bị thay)
    },
    {
      key: "FERTILIZE",
      color: "#FFBF00",
      srcs: [...FERTILIZE, ...FERTILIZE_ALMOST, ...FERTILIZE_HALFWAY],
      filter: (img) => isFertilizeEligible(img),
    },
    {
      key: "CROPS",
      color: "#16a34a",
      srcs: SEEDS,
      clicks: 2, // mỗi ảnh được click 2 lần liên tiếp
      stopWhen: (img) => isEmptySoilWithoutSeeds(img), // dừng cả nhóm khi gặp ô đất trống mà hotbar hết hạt
    },

    // Thêm nhóm mới tại đây, ví dụ:
    // {
    //   key: "FRUIT",
    //   color: "#db2777",
    //   srcs: ["https://sunflower-land.com/game-assets/..."],
    // },
  ];


  const CLOSE_DIV_CLASS = "mb-1 w-full flex justify-center";
  const CLOSE_DIV_TEXT = "Close";
  const CONTAINER_SELECTOR = "div.w-full.h-full.relative";
  // Mỗi ô đất (plot) được bọc trong 1 div cùng class với CONTAINER_SELECTOR
  // (dùng chung vì trùng class thật trên trang), bên trong có thể chứa 1 div
  // chỉ báo trạng thái (ví dụ: đã bón phân) theo FERTILIZE_INDICATOR_SELECTOR.
  const FERTILIZE_INDICATOR_SELECTOR = "div.absolute.z-20.pointer-events-none.flex";
  // Div bọc ảnh cây (có class cursor-pointer) nằm NGANG HÀNG với các div chỉ báo,
  // nên phải lấy parent của nó mới là "ô đất" chứa cả ảnh cây lẫn div chỉ báo.
  const PLOT_CLICKABLE_SELECTOR = "div.cursor-pointer";
  // Tài nguyên (IRON, GOLD) chỉ click được khi div cursor-pointer là tổ tiên cách ảnh đúng
  // `levels` cấp (IRON: 1, GOLD: 2). Trạng thái chưa sẵn sàng: ảnh nằm trong div.opacity-50
  // bên trong div.pointer-events-none, không có div cursor-pointer ở cấp đó.
  const RESOURCE_CLICKABLE_SELECTOR = "div.cursor-pointer";
  const TARGET_FERTILIZED = new Set(FERTILIZED);
 
  // Khoảng delay giữa mỗi click.
  const CLICK_DELAY_MIN_MS = 10;
  const CLICK_DELAY_MAX_MS = 20;
 
  MANUAL_GROUPS.forEach((g) => {
    g.targetSet = new Set(g.srcs);
    console.log(`${g.key}: ${g.srcs.length} -> unique ${g.targetSet.size}`);
  });
 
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
 
  function isResourceClickable(img, levels) {
    let node = img;
    for (let i = 0; i < levels; i++) node = node?.parentElement;
    return node?.matches(RESOURCE_CLICKABLE_SELECTOR) ?? false;
  }
 
  // Điều kiện riêng cho nhóm FERTILIZE: chỉ click ô đất (seedling) khi ô đó CHƯA bón phân.
  // Ô đất có thể chứa NHIỀU div chỉ báo (FERTILIZE_INDICATOR_SELECTOR), mỗi div chứa img khác nhau.
  //   - Đã bón phân: có ÍT NHẤT 1 div chỉ báo chứa <img> có src thuộc FERTILIZED -> bỏ qua
  //   - Chưa bón phân: không div chỉ báo nào chứa img thuộc FERTILIZED
  //     (kể cả không có div chỉ báo, hoặc có div chỉ báo nhưng chỉ chứa img khác) -> được click
  function isFertilizeEligible(img) {
    // closest(CONTAINER_SELECTOR) một mình sẽ trả về chính div cursor-pointer (cũng có class
    // "w-full h-full relative"), div này KHÔNG chứa div chỉ báo -> không bao giờ phát hiện được.
    const clickable = img.closest(PLOT_CLICKABLE_SELECTOR);
    const plot = clickable ? clickable.parentElement : img.closest(CONTAINER_SELECTOR);
    if (!plot) return true; // không xác định được plot -> không chặn, vẫn cho click
 
    const alreadyFertilized = [...plot.querySelectorAll(FERTILIZE_INDICATOR_SELECTOR)].some(
      (indicator) =>
        [...indicator.querySelectorAll("img")].some((el) =>
          TARGET_FERTILIZED.has(el.getAttribute("src"))
        )
    );
    return !alreadyFertilized;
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
 
  // Game chỉ lắng nghe onClick (đã kiểm tra props React), nên click nhiều lần = N lần click liên tiếp,
  // không bắn thêm sự kiện dblclick.
  async function multiClick(el, times) {
    for (let i = 0; i < times; i++) {
      if (i > 0) await sleep(randomDelay());
      el.click();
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
 
    let targets = [...getContainer().querySelectorAll("img")].filter(
      (el) => group.targetSet.has(el.getAttribute("src"))
    );
    const matchedCount = targets.length;
    if (typeof group.filter === "function") {
      targets = targets.filter(group.filter);
    }
    console.log(`${group.key}: tìm thấy ${matchedCount} ảnh khớp, ${targets.length} ảnh được click (${matchedCount - targets.length} bị loại bởi filter).`);
 
    try {
      for (const el of targets) {
        if (!el.isConnected) continue;
        // Kiểm tra tại thời điểm click vì hạt cạn dần trong lúc chạy.
        if (group.stopWhen?.(el)) {
          console.log(`${group.key}: stopWhen thỏa, dừng.`);
          break;
        }
        const times = group.clicks ?? 1;
        const target = group.targetSelector ? el.closest(group.targetSelector) : el;
        if (!target) {
          throw new Error(`${group.key}: không tìm thấy ${group.targetSelector} bao quanh ảnh.`);
        }
        await multiClick(target, times);
        logClick(`Đã click x${times} (${group.key}):`, el);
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
  // Thêm cây mới: thêm 1 object vào AUTO_CROPS (crop = tên thư mục ảnh hạt của cây trong game-assets/crops).
  // Điều kiện chạy: slot đầu hotbar là seed.png của đúng cây và còn hạt (assertAutoReady, không thỏa thì throw).
  // Mỗi lượt = 1 lần runManualClick (srcs = SEEDS như nhóm CROPS): thu hoạch MỌI cây đã chín (kể cả cây khác cây đã chọn),
  // trồng lại cây đã chọn ở click 2, và trồng cả ô đất trống. Cây đang mọc không bị đụng tới.
  // Lượt kế tiếp do polling DOM, không phụ thuộc thời gian chờ của cây.
  const AUTO_CROPS = [
    { key: "SUNFLOWER", color: "#eab308", crop: "sunflower" },
    { key: "POTATO", color: "#a16207", crop: "potato" },
    { key: "RHUBARB", color: "#be123c", crop: "rhubarb" },
    { key: "ZUCCHINI", color: "#15803d", crop: "zucchini" },
    { key: "PUMPKIN", color: "#c2410c", crop: "pumpkin" },
    { key: "CARROT", color: "#f97316", crop: "carrot" },
    { key: "YAM", color: "#7c3aed", crop: "yam" },
  ];
  const CROPS_BASE_URL = "https://sunflower-land.com/game-assets/crops";
  const AUTO_POLL_MS = 5000; // chu kỳ quét ô chín / ô trống
  const AUTO_MASTER_COLOR = "#0f766e";
  const AUTO_STOP_COLOR = "#dc2626";

  // Cây đang auto, null = không chạy. Stop = đặt về null; lượt đang chạy tự dừng ở lần kiểm tra kế tiếp (stopWhen).
  let runningAuto = null;
  let autoTimer = null;

  // Throw nếu không đủ điều kiện: đúng trang, slot đầu hotbar là hạt của cây này và còn hạt.
  function assertAutoReady(auto) {
    if (!isAllowedPage()) throw new Error(`AUTO ${auto.key}: sai trang.`);
    const seedSlot = findSeedSlot();
    if (!seedSlot) throw new Error(`AUTO ${auto.key}: slot đầu hotbar không có hạt.`);
    const isThisSeed = [...seedSlot.querySelectorAll("img")].some((el) => el.getAttribute("src") === auto.seedSrc);
    if (!isThisSeed) throw new Error(`AUTO ${auto.key}: slot đầu hotbar không phải hạt ${auto.key}.`);
    if (seedSlot.querySelector(SEED_COUNT_BADGE_SELECTOR) === null) throw new Error(`AUTO ${auto.key}: hết hạt.`);
  }

  // Còn ô đã chín (cây bất kỳ) hoặc ô đất trống để xử lý không.
  function hasAutoTargets(auto) {
    return [...getContainer().querySelectorAll("img")].some((el) => auto.group.targetSet.has(el.getAttribute("src")));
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

  // Mỗi tick: kiểm tra điều kiện, chạy 1 lượt nếu có việc, rồi mới hẹn tick kế tiếp
  // (setTimeout nối tiếp nên các lượt không bao giờ chồng nhau). Lỗi: dừng auto rồi throw tiếp.
  async function autoTick(auto) {
    try {
      assertAutoReady(auto);
      // Đang chạy nhóm khác (thủ công) thì bỏ qua tick này, tick sau thử lại.
      if (!runningGroup && hasAutoTargets(auto)) await runManualClick(auto.group);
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
    auto.seedSrc = `${CROPS_BASE_URL}/${auto.crop}/seed.png`;
    // Nhóm cho runManualClick, cùng đối tượng click với nhóm CROPS (không có button: nút cây do Auto quản lý).
    auto.group = {
      key: `AUTO_${auto.key}`,
      srcs: SEEDS,
      targetSet: new Set(SEEDS),
      clicks: 2, // click 1 thu hoạch, click 2 trồng lại (giống nhóm CROPS)
      stopWhen: () => {
        if (runningAuto !== auto) return true; // đã bấm Stop
        assertAutoReady(auto); // hết hạt / đổi slot / sai trang -> throw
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
