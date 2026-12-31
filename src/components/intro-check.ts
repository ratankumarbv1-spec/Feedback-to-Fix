// Runs before the page is drawn, so the animation never flashes up on later visits in the same tab.
export const INTRO_CHECK = `try{if(sessionStorage.getItem("intro"))document.documentElement.dataset.intro="done"}catch{}`;
