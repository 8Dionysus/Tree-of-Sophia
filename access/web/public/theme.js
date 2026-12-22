// Before the first paint a new home follows the system. Back restores the palette
// of that history entry. A stand can also have a saved theme of its own.
(function(){
  const root=document.documentElement;
  let saved=null;
  try{
    if(root.dataset&&'systemTheme' in root.dataset){
      if(performance.getEntriesByType('navigation')[0]?.type==='back_forward')saved=history.state?.treeTheme;
    }else saved=localStorage.getItem('tos.public-research.theme.v1');
  }catch{}
  const dark=typeof matchMedia!=='function'||matchMedia('(prefers-color-scheme: dark)').matches;
  const theme=/^(midnight|noon)$/.test(saved||'')?saved:dark?'midnight':'noon';
  root.setAttribute('data-site-theme',theme);
  root.style.colorScheme=theme==='midnight'?'dark':'light';
  const meta=document.querySelector('meta[name="theme-color"]');
  if(meta&&theme==='noon'){meta.dataset.night=meta.content;meta.content='#F4EFE4';}
})();
