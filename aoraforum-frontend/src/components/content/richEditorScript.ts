export const richEditorScript = String.raw`
;(function () {
  window.disposePostEditor?.()
  const article = document.getElementById('article')
  const listeners = []
  let savedRange = null
  let selectedMedia = article.querySelector('figure[data-selected]')
  let composing = false
  let requestedFontSize = 32
  let selectionTimer = null

  function send(type, payload) {
    window.ReactNativeWebView.postMessage(JSON.stringify({ ...payload, type }))
  }

  function listen(target, event, listener) {
    target.addEventListener(event, listener)
    listeners.push(function () {
      target.removeEventListener(event, listener)
    })
  }

  function id() {
    return 'xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx'.replace(
      /[xy]/g,
      function (letter) {
        const random = Math.floor(Math.random() * 16)
        return (letter === 'x' ? random : (random & 3) | 8).toString(16)
      }
    )
  }

  function escape(value) {
    const node = document.createElement('span')
    node.textContent = value
    return node.innerHTML.replace(/"/g, '&quot;')
  }

  function color(value) {
    if (/^#[a-f0-9]{6}$/i.test(value)) {
      return value
    }
    const parts = value.match(/^rgb\(\s*(\d+),\s*(\d+),\s*(\d+)\s*\)$/)
    return parts
      ? '#' +
          parts
            .slice(1)
            .map(function (part) {
              return Number(part).toString(16).padStart(2, '0')
            })
            .join('')
      : null
  }

  function spans(element) {
    const result = []

    function walk(node, inherited) {
      if (node.nodeType === Node.TEXT_NODE) {
        if (node.textContent) {
          const next = { ...inherited, text: node.textContent }
          const previous = result[result.length - 1]
          if (
            previous &&
            JSON.stringify({ ...previous, text: '' }) ===
              JSON.stringify({ ...next, text: '' })
          ) {
            previous.text += next.text
          } else {
            result.push(next)
          }
        }
        return
      }
      if (node.nodeType !== Node.ELEMENT_NODE) {
        return
      }
      if (node.tagName === 'BR') {
        if (node.nextSibling || node.previousSibling) {
          result.push({ ...inherited, text: '\n' })
        }
        return
      }

      const style = node.style
      const next = { ...inherited }
      const nestedParagraph =
        node !== element && ['P', 'DIV', 'BLOCKQUOTE'].includes(node.tagName)
      if (
        nestedParagraph &&
        result.length &&
        !result[result.length - 1].text.endsWith('\n')
      ) {
        result.push({ ...inherited, text: '\n' })
      }
      if (
        ['B', 'STRONG'].includes(node.tagName) ||
        Number(style.fontWeight) >= 600 ||
        style.fontWeight === 'bold'
      ) {
        next.bold = true
      } else if (
        style.fontWeight === 'normal' ||
        (style.fontWeight && Number(style.fontWeight) <= 500)
      ) {
        next.bold = false
      }
      if (['I', 'EM'].includes(node.tagName) || style.fontStyle === 'italic') {
        next.italic = true
      } else if (style.fontStyle === 'normal') {
        next.italic = false
      }
      if (node.tagName === 'U' || style.textDecoration.includes('underline')) {
        next.underline = true
      }
      if (
        ['S', 'STRIKE', 'DEL'].includes(node.tagName) ||
        style.textDecoration.includes('line-through')
      ) {
        next.strike = true
      }
      if (style.textDecoration === 'none') {
        next.underline = false
        next.strike = false
      }
      if (style.color || node.getAttribute('color')) {
        next.color = color(style.color || node.getAttribute('color'))
      }
      if (style.fontSize) {
        const size = Number.parseInt(style.fontSize, 10)
        next.fontSize = Number.isFinite(size)
          ? Math.max(12, Math.min(32, size))
          : null
      }
      if (
        node.tagName === 'A' &&
        /^https?:\/\//i.test(node.getAttribute('href') || '')
      ) {
        next.url = node.getAttribute('href')
      }
      node.childNodes.forEach(function (child) {
        walk(child, next)
      })
      if (
        nestedParagraph &&
        node.nextSibling &&
        result.length &&
        !result[result.length - 1].text.endsWith('\n')
      ) {
        result.push({ ...inherited, text: '\n' })
      }
    }

    const defaults = {
      bold: false,
      italic: false,
      underline: false,
      strike: false,
      color: null,
      fontSize: null,
      url: null
    }
    walk(element, defaults)
    return result
  }

  function blocks() {
    const result = []
    const seen = new Set()

    function read(element, listType) {
      if (element.nodeType === Node.TEXT_NODE) {
        if (!element.textContent.trim()) {
          return
        }
        const paragraph = document.createElement('p')
        const selection = window.getSelection()
        const anchor = selection?.anchorNode
        const anchorOffset = selection?.anchorOffset
        const focus = selection?.focusNode
        const focusOffset = selection?.focusOffset
        element.replaceWith(paragraph)
        paragraph.appendChild(element)
        if (anchor?.isConnected && focus?.isConnected) {
          selection.setBaseAndExtent(anchor, anchorOffset, focus, focusOffset)
        }
        element = paragraph
      }
      if (element.nodeType !== Node.ELEMENT_NODE) {
        return
      }
      if (['UL', 'OL'].includes(element.tagName)) {
        Array.from(element.children).forEach(function (child) {
          read(child, element.tagName === 'OL' ? 'ordered' : 'bullet')
        })
        return
      }

      if (!element.dataset.id || seen.has(element.dataset.id)) {
        element.dataset.id = id()
      }
      seen.add(element.dataset.id)
      let type = listType || 'text'
      if (/^H[1-3]$/.test(element.tagName)) {
        type = 'heading'
      } else if (element.tagName === 'BLOCKQUOTE') {
        type = 'quote'
      } else if (
        element.tagName === 'FIGURE' ||
        element.dataset.type === 'divider'
      ) {
        type = element.dataset.type
      }
      element.dataset.type = type

      const media = ['image', 'video', 'youtube', 'divider'].includes(type)
      const content = media ? null : spans(element)
      const text = content
        ? content
            .map(function (span) {
              return span.text
            })
            .join('')
        : element.querySelector('figcaption')?.textContent || ''
      result.push({
        id: element.dataset.id,
        type,
        text,
        bold: false,
        italic: false,
        url: type === 'youtube' ? element.dataset.url : null,
        mediaId: element.dataset.mediaId || null,
        spans: content,
        align: ['left', 'center', 'right'].includes(element.style.textAlign)
          ? element.style.textAlign
          : 'left',
        level: type === 'heading' ? Number(element.tagName[1]) : null,
        width:
          media && type !== 'divider'
            ? Number(element.dataset.width || 100)
            : null
      })
    }

    Array.from(article.childNodes).forEach(function (child) {
      read(child, null)
    })
    return result
  }

  function height() {
    send('height', {
      height: Math.ceil(article.getBoundingClientRect().height) + 24
    })
  }

  function currentBlock() {
    if (selectedMedia && article.contains(selectedMedia)) {
      return selectedMedia
    }
    const selection = window.getSelection()
    let node = selection && selection.anchorNode
    if (!node || !article.contains(node)) {
      node = savedRange && savedRange.startContainer
    }
    if (node && node.nodeType === Node.TEXT_NODE) {
      node = node.parentElement
    }
    return node && node.closest
      ? node.closest('[data-id]') ||
          node.closest('p, h1, h2, h3, blockquote, li')
      : null
  }

  function reportSelection() {
    const selection = window.getSelection()
    if (
      selection &&
      selection.rangeCount &&
      article.contains(selection.anchorNode)
    ) {
      savedRange = selection.getRangeAt(0).cloneRange()
    }
    const block = currentBlock()
    let anchor = selection && selection.anchorNode
    if (!anchor || !article.contains(anchor)) {
      anchor = savedRange && savedRange.startContainer
    }
    const element =
      anchor?.nodeType === Node.TEXT_NODE ? anchor.parentElement : anchor
    const style =
      element?.nodeType === Node.ELEMENT_NODE ? getComputedStyle(element) : null
    const media = block?.tagName === 'FIGURE'
    let align = block ? getComputedStyle(block).textAlign : null
    if (align === 'start') {
      align = 'left'
    } else if (align === 'end') {
      align = 'right'
    }
    const rectangle = savedRange && savedRange.getBoundingClientRect()
    send('selection', {
      blockId: block?.dataset.id || null,
      media,
      caption: block?.querySelector('figcaption')?.textContent || '',
      blockType: block?.dataset.type || null,
      align,
      level:
        block && /^H[1-3]$/.test(block.tagName)
          ? Number(block.tagName[1])
          : null,
      width: media ? Number(block.dataset.width || 100) : null,
      fontSize:
        !media && style ? Math.round(Number.parseFloat(style.fontSize)) : null,
      color: !media && style ? color(style.color) : null,
      link: !!element?.closest('a'),
      bold: !media && document.queryCommandState('bold'),
      italic: !media && document.queryCommandState('italic'),
      underline: !media && document.queryCommandState('underline'),
      strikeThrough: !media && document.queryCommandState('strikeThrough'),
      canUndo: document.queryCommandEnabled('undo'),
      canRedo: document.queryCommandEnabled('redo'),
      top: rectangle && rectangle.height ? rectangle.bottom : null
    })
  }

  function normalizeFontSizes() {
    article.querySelectorAll('font[size="7"], span').forEach(function (span) {
      if (span.tagName === 'FONT' || span.style.fontSize === 'xxx-large') {
        span.removeAttribute('size')
        span.style.fontSize = requestedFontSize + 'px'
      }
    })
  }

  function changed() {
    if (composing) {
      return
    }
    normalizeFontSizes()
    send('change', { blocks: blocks() })
    height()
    reportSelection()
  }

  function restore() {
    article.focus()
    if (savedRange && article.contains(savedRange.startContainer)) {
      const selection = window.getSelection()
      selection.removeAllRanges()
      selection.addRange(savedRange)
    }
  }

  function clearMedia() {
    if (selectedMedia) {
      selectedMedia.removeAttribute('data-selected')
      selectedMedia = null
    }
  }

  window.setPostContent = function (html) {
    const activeId = currentBlock()?.dataset.id
    clearMedia()
    article.innerHTML = html || '<p><br></p>'
    savedRange = null
    if (activeId) {
      const active = Array.from(article.querySelectorAll('[data-id]')).find(
        function (element) {
          return element.dataset.id === activeId
        }
      )
      if (active) {
        const range = document.createRange()
        range.selectNodeContents(active)
        range.collapse(false)
        savedRange = range
      }
    }
    blocks()
    height()
  }

  window.setPostEditable = function (editable) {
    article.contentEditable = editable ? 'true' : 'false'
    article.querySelectorAll('button').forEach(function (button) {
      button.disabled = !editable
    })
  }

  window.flushPostContent = function () {
    article.blur()
    composing = false
    setTimeout(function () {
      try {
        normalizeFontSizes()
        send('flushed', { blocks: blocks() })
      } catch {
        send('flush-error', {})
      }
    }, 0)
  }

  window.blurPostEditor = function () {
    article.blur()
    composing = false
    changed()
  }

  window.insertPostBlock = function (html) {
    if (article.contentEditable !== 'true') {
      return
    }
    restore()
    let block = currentBlock()
    if (block && block.tagName === 'LI') {
      block = block.closest('ul,ol')
    }
    const fragment = document.createElement('div')
    fragment.innerHTML = html
    const paragraph = document.createElement('p')
    paragraph.innerHTML = '<br>'
    const inserted = [...fragment.children, paragraph]
    if (block && article.contains(block)) {
      block.after(...inserted)
    } else {
      article.append(...inserted)
    }
    clearMedia()
    const range = document.createRange()
    range.selectNodeContents(paragraph)
    range.collapse(true)
    savedRange = range
    restore()
    changed()
  }

  window.formatPost = function (command, value) {
    if (article.contentEditable !== 'true') {
      return
    }
    restore()
    const block = currentBlock()
    if (command === 'width' && selectedMedia) {
      selectedMedia.dataset.width = value
      selectedMedia.querySelector('.visual').style.width = value + '%'
    } else if (command === 'caption' && selectedMedia) {
      let caption = selectedMedia.querySelector('figcaption')
      if (!caption) {
        caption = document.createElement('figcaption')
        selectedMedia.append(caption)
      }
      caption.textContent = value
    } else if (command.startsWith('justify') && block) {
      const align = {
        justifyLeft: 'left',
        justifyCenter: 'center',
        justifyRight: 'right'
      }[command]
      block.style.textAlign = align
      const visual = block.querySelector('.visual')
      if (visual) {
        visual.style.marginLeft = align === 'left' ? '0' : 'auto'
        visual.style.marginRight = align === 'center' ? 'auto' : '0'
      }
    } else if (command === 'fontSize') {
      requestedFontSize = value
      document.execCommand('fontSize', false, '7')
      normalizeFontSizes()
    } else if (command === 'link') {
      const selected = window.getSelection().toString()
      const text = value.text || selected || value.url
      document.execCommand(
        'insertHTML',
        false,
        '<a href="' + escape(value.url) + '">' + escape(text) + '</a>'
      )
    } else if (command === 'clear') {
      document.execCommand('removeFormat', false)
      document.execCommand('unlink', false)
    } else {
      document.execCommand(command, false, value || null)
    }
    changed()
  }

  window.removePostBlock = function (blockId) {
    const block = Array.from(article.querySelectorAll('[data-id]')).find(
      function (element) {
        return element.dataset.id === blockId
      }
    )
    if (block) {
      block.remove()
      clearMedia()
      changed()
    }
  }

  listen(article, 'compositionstart', function () {
    composing = true
  })
  listen(article, 'compositionend', function () {
    composing = false
    changed()
  })
  listen(article, 'blur', function () {
    composing = false
    changed()
  })
  listen(article, 'input', function () {
    clearMedia()
    changed()
  })
  function lineBreak(event) {
    if (
      (event.key === 'Enter' || event.inputType === 'insertParagraph') &&
      !event.isComposing &&
      !composing
    ) {
      const block = currentBlock()
      if (block && ['P', 'DIV'].includes(block.tagName)) {
        event.preventDefault()
        document.execCommand('insertLineBreak', false)
      }
    }
  }
  listen(article, 'keydown', lineBreak)
  listen(article, 'beforeinput', lineBreak)
  listen(article, 'paste', function (event) {
    event.preventDefault()
    document.execCommand(
      'insertText',
      false,
      event.clipboardData.getData('text/plain')
    )
  })
  listen(article, 'click', function (event) {
    const figure = event.target.closest('figure')
    if (!figure) {
      clearMedia()
      return
    }
    clearMedia()
    selectedMedia = figure
    figure.setAttribute('data-selected', 'true')
    const action = event.target.closest('[data-action]')?.dataset.action
    if (action === 'remove') {
      send('remove', { blockId: figure.dataset.id })
    } else if (action === 'up' && figure.previousElementSibling) {
      figure.previousElementSibling.before(figure)
      changed()
    } else if (action === 'down' && figure.nextElementSibling) {
      figure.nextElementSibling.after(figure)
      changed()
    }
    reportSelection()
    event.preventDefault()
  })
  listen(article, 'click', function (event) {
    if (event.target.closest('a')) {
      event.preventDefault()
    }
  })
  listen(document, 'selectionchange', function () {
    clearTimeout(selectionTimer)
    selectionTimer = setTimeout(reportSelection, 80)
  })
  const observer = new ResizeObserver(height)
  observer.observe(article)
  window.disposePostEditor = function () {
    listeners.forEach(function (remove) {
      remove()
    })
    observer.disconnect()
    clearTimeout(selectionTimer)
  }
  document.execCommand('defaultParagraphSeparator', false, 'p')
  document.execCommand('styleWithCSS', false, true)
  blocks()
  height()
  reportSelection()
  send('ready', {})
})()
true
`
