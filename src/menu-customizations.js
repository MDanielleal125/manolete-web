window.ManoleteCustomizations = (() => {
  function get(item) {
    const text = (item.name + ' ' + item.desc).normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase();
    const has = re => re.test(text);
    let labels = [];
    switch (item.cat) {
      case 'Hamburguesas':
        labels = ['Sin cebolla','Sin queso','Sin salsas'];
        break;
      case 'Perros':
        labels = ['Sin cebolla','Sin queso','Sin salsas'];
        break;
      case 'Papas':
        labels = ['Sin cebolla','Sin queso','Sin salsas'];
        break;
      case 'Desgranados':
        labels = ['Sin tártara','Sin queso','Sin tocineta'];
        break;
      case 'Carnes y picadas':
        if(has(/tacolete/))return ['Sin queso'];
        labels = [
          ...(has(/ensalada/) ? ['Sin ensalada'] : []),
          ...(has(/chatas?|carne|cerdo|picada/) ? ['Carne bien asada','Carne 3/4'] : []),
          ...(has(/rellena/) ? ['Sin rellena'] : [])
        ].slice(0,3);
        break;
    }
    return labels;
  }
  function render(item, escape) {
    const labels = get(item);
    if (!labels.length) return '';
    return '<fieldset class="custom-options"><legend>Opcional</legend><div class="custom-grid">'+
      labels.map(label => '<label class="custom-check"><input type="checkbox" class="custom-choice" value="'+escape(label)+'"><span>'+escape(label)+'</span></label>').join('')+
      '</div></fieldset>';
  }
  function bind(form) {
    form.addEventListener('change', e => {
      const changed = e.target;
      if (!changed.matches('.custom-choice') || !changed.checked) return;
      if (['Carne bien asada','Carne 3/4'].includes(changed.value)) {
        form.querySelectorAll('.custom-choice:checked').forEach(other => {
          if (other !== changed && ['Carne bien asada','Carne 3/4'].includes(other.value)) other.checked = false;
        });
      }
    });
  }
  function read(form) {
    return Array.from(form.querySelectorAll('.custom-choice:checked'), el => el.value);
  }
  return {get, render, bind, read};
})();
