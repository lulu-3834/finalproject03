// 抓取所有的貼紙與接收區
const stickers = document.querySelectorAll('.sticker-item, .person-sticker');
const zones = document.querySelectorAll('.drop-zone');

let draggedElement = null;
let isClone = false; // 用來記錄目前抓起來的是「右邊選單的原始貼紙」還是「已經貼上後的複製貼紙」

// ==========================================
// 1. 初始化：幫原本選單裡的貼紙綁定事件
// ==========================================


function setupDragEvents(element) {
  element.addEventListener('dragstart', (e) => {
    // 確保抓到有 draggable="true" 的元素
    draggedElement = e.target.closest('[draggable="true"]');
    
    if (draggedElement) {
      isClone = draggedElement.closest('.drop-zone') !== null;
      e.dataTransfer.setData('text/plain', draggedElement.id);

      // 🌟 終極殺手鐧：自訂拖曳重影！ 🌟
      if (draggedElement.classList.contains('sticker-circle')||draggedElement.classList.contains('person-sticker')) {
        // 1. 我們先偷偷複製一顆一模一樣的圓圈
        const ghost = draggedElement.cloneNode(true);
        const rect = draggedElement.getBoundingClientRect();
        
        // 💡 終極修正：強制鎖死替身的尺寸！不准它因為 width: 100% 而暴走膨脹！
        ghost.style.width = rect.width + 'px';
        ghost.style.height = rect.height + 'px';
        // 2. 確保這顆複製的圓圈絕對沒有陰影和任何邊框干擾
        ghost.style.boxShadow = 'none';
        ghost.style.border = 'none';
        // 確保它在視窗之外，不會被使用者看到
        ghost.style.position = 'absolute';
        ghost.style.top = '-1000px'; 
        ghost.style.right = '-1000px';

        // 3. 把它加到網頁裡 (瀏覽器需要它在 DOM 裡才能產生重影)
        document.body.appendChild(ghost);

        // 4. 計算滑鼠游標應該在圓圈的哪裡 (通常是正中心)
        // const rect = draggedElement.getBoundingClientRect();
        const offsetX = rect.width / 2;
        const offsetY = rect.height / 2;

        // 5. 告訴瀏覽器：「用這顆乾淨的 ghost 當作影子！」
        e.dataTransfer.setDragImage(ghost, offsetX, offsetY);

        // 6. 拖曳開始後，馬上把這顆隱形的 ghost 刪掉，保持網頁乾淨
        setTimeout(() => {
          if(document.body.contains(ghost)) {
             document.body.removeChild(ghost);
          }
        }, 0);
      }
    }
  });

  element.addEventListener('dragend', (e) => {
    draggedElement = null;
  });
}

// 替初始畫面的所有貼紙進行綁定
stickers.forEach(sticker => setupDragEvents(sticker));

// ==========================================
// 2. 接收區（身體部位與下方大格子）的事件處理
// ==========================================
zones.forEach(zone => {
  zone.addEventListener('dragover', (e) => {
    e.preventDefault(); // 允許放開
  });

  zone.addEventListener('dragenter', (e) => {
    e.preventDefault();
    zone.classList.add('hovered');
  });

  zone.addEventListener('dragleave', () => {
    zone.classList.remove('hovered');
  });

  zone.addEventListener('drop', (e) => {
    e.preventDefault();
    zone.classList.remove('hovered');
    
    if (!draggedElement) return;

    // --- 狀況 A：如果是下方的「求助大格子」 ---
    if (zone.id === 'zone-help-target') {
      if (draggedElement.classList.contains('person-sticker')) {
        
        // 如果是把「格子內舊的貼紙」在格子內部移動，不重複複製
        if (isClone) return;

        // 隱藏提示文字
        const placeholder = zone.querySelector('.placeholder-text');
        if (placeholder) placeholder.style.display = 'none';
        
        // 複製一份新的放進去
        const clone = draggedElement.cloneNode(true);
        clone.style.width = ''; 
        clone.style.padding = '';
        
        // 【關鍵】新複製出來的貼紙也要給他綁定拖曳事件，之後才能被「拖走刪除」
        setupDragEvents(clone);
        zone.appendChild(clone);
      }
    } 
    // --- 狀況 B：如果是「身體上的紅綠燈感應點」 ---
    else {
      if (!draggedElement.classList.contains('person-sticker')) {
        
        // 如果是原本就在這顆身體點上的，不用重複處理
        if (isClone && draggedElement.parentNode === zone) return;

        const clone = draggedElement.cloneNode(true);
        clone.style.width = '100%';
        clone.style.height = '100%';
        
        // 清空原本該部位的舊貼紙，並塞入新貼紙
        zone.innerHTML = ''; 
        
        // 【關鍵】新複製出來的貼紙也要綁定拖曳事件，之後才能被「拖走刪除」
        setupDragEvents(clone);
        zone.appendChild(clone);
      }
    }
  });
});

// ==========================================
// 3. 【全新核心邏輯】拖到任何空白處（框框外）就刪除貼紙
// ==========================================
document.addEventListener('dragover', (e) => {
  e.preventDefault(); // 必須允許在整個網頁畫面上拖曳
});

document.addEventListener('drop', (e) => {
  // 如果目前抓著的是「已經貼在畫面上」的貼紙，而且放開時的位置「不在任何框框內」
  if (draggedElement && isClone && !e.target.closest('.drop-zone')) {
    
    const parentZone = draggedElement.parentNode;
    
    // 將貼紙從畫面上直接拔除（消失）
    draggedElement.remove();
    console.log("貼紙已被拖出框外刪除");

    // 額外貼心檢查：如果下方求助大格子裡的貼紙都被刪光了，就把提示文字叫回來
    if (parentZone && parentZone.id === 'zone-help-target') {
      const remainingStickers = parentZone.querySelectorAll('.person-sticker');
      if (remainingStickers.length === 0) {
        const placeholder = parentZone.querySelector('.placeholder-text');
        if (placeholder) placeholder.style.display = 'block';
      }
    }
    
    draggedElement = null;
  }
});