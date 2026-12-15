const filters = document.querySelector('.filters')
if (filters && document.querySelector('#results tbody')) {
  const rows = [...document.querySelectorAll('#results tbody tr')]
  const selects = [...filters.querySelectorAll('select')]
  selects.forEach((select, i) => {
    const values = rows.map(row => row.cells[i+1].textContent)
    select.add(new Option('All', ''))
    for (const value of [...new Set(values)].sort()) select.add(new Option(value))
  })
  filters.hidden = false
  filters.addEventListener('change', () => {
    let count = 0
    for (const row of rows) {
      row.hidden = selects.some((s,i) => s.value && s.value !== row.cells[i+1].textContent)
      if (!row.hidden) count++
    }
    filters.querySelector('span').textContent = count + ' results'
  })
}

const money = new Intl.NumberFormat('en-US',{style:'currency', currency:'USD'})
const form = document.querySelector('#own-form')
const query = new URLSearchParams(location.search)
if (form) {
  const horse = form.elements.horse
  if ([...horse.options].some(o => o.value === query.get('horse'))) horse.value = query.get('horse')
  form.addEventListener('submit', async event => {
    event.preventDefault()
    const button = form.querySelector('button')
    const status = form.querySelector('[role=status]')
    const data = Object.fromEntries(new FormData(form))
    button.disabled = true
    status.textContent = 'Sending…'
    try {
      const result = await fetch('/api/inquiry', {
        method:'POST', headers:{'Content-Type':'application/json'},
        body:JSON.stringify(data), signal:AbortSignal.timeout(13000)
      })
      if (!result.ok || !(await result.json()).sent) throw Error()
      status.textContent = 'Thanks for reaching out. Your inquiry was sent to the stable.'
      form.reset()
    } catch {
      const link = document.createElement('a')
      link.textContent = 'Open your email app to send it'
      const body = Object.entries(data).filter(([key]) => key !== 'website').map(([key,value]) => key+' — '+value).join('\n')
      link.href = document.querySelector('#inquire a[href^="mailto:"]').href +
        '?subject=Ownership%20inquiry&body='+encodeURIComponent(body)
      status.textContent = 'Delivery unconfirmed. Your answers are still here. '
      status.append(link)
    } finally {
      button.disabled = false
    }
  })
}

for (const calc of document.querySelectorAll('.calculator')) {
  const [share, other, earnings] = calc.querySelectorAll('input')
  const [purchase, monthly, annual] = calc.querySelectorAll('dd')
  const ask = calc.parentElement.querySelector('.ask')
  function update() {
    const fraction = share.valueAsNumber / 100
    const daily = fraction * Number(calc.dataset.rate)
    calc.querySelector('output').value = share.value+'%'
    if (Number(calc.dataset.price)>0) purchase.textContent = money.format(fraction*Number(calc.dataset.price))
    monthly.textContent = money.format(30*daily)
    annual.textContent = money.format(365*daily)
    calc.querySelector('strong').textContent = other.validity.valid ?
      money.format(30*daily+fraction*Number(other.value)) : 'Check cost'
    calc.querySelector('details b').textContent = earnings.value && earnings.validity.valid ?
      money.format(fraction * earnings.valueAsNumber) : '—'
    ask.textContent = 'Ask about '+share.value+'%'
  }
  calc.addEventListener('input', update)
  if (form) ask.addEventListener('click', event => {
    event.preventDefault()
    form.elements.horse.value = ask.dataset.name
    form.elements.share.value = share.value+'%'
    location.hash = 'inquire'
    form.elements.name.focus({preventScroll:true})
  })
  update()
}
