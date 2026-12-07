(function () {
    'use strict';

    var script = document.currentScript;
    if (!script) return;

    var partner = script.getAttribute('data-partner') || '';
    var widgetOrigin = 'https://www.tatturist.ru';
    var widgetUrl = new URL('/widget/', widgetOrigin);
    var theme = script.getAttribute('data-theme') || 'light';
    var columns = script.getAttribute('data-columns') || '3';
    var title = script.getAttribute('data-title') || '';

    widgetUrl.searchParams.set('partner', partner);
    widgetUrl.searchParams.set('theme', theme);
    widgetUrl.searchParams.set('columns', columns);
    if (title) widgetUrl.searchParams.set('title', title);

    var host = document.createElement('div');
    host.className = 'tatturist-booking-widget';
    host.style.width = '100%';
    host.style.maxWidth = '100%';

    var frame = document.createElement('iframe');
    frame.src = widgetUrl.toString();
    frame.title = title || 'Бронирование экскурсий';
    frame.loading = 'eager';
    frame.setAttribute('allow', 'payment');
    frame.style.display = 'block';
    frame.style.width = '100%';
    frame.style.height = '640px';
    frame.style.border = '0';
    frame.style.overflow = 'hidden';
    frame.style.background = 'transparent';

    host.appendChild(frame);
    var mount = document.getElementById('tatturist-excursions');
    if (mount && !mount.querySelector('.tatturist-booking-widget')) {
        mount.appendChild(host);
    } else {
        script.parentNode.insertBefore(host, script.nextSibling);
    }

    function isolatedContent(overlay) {
        var root = overlay.attachShadow({mode: 'open'});
        var style = document.createElement('style');
        style.textContent = ':host{font-family:Arial,sans-serif}*,*::before,*::after{box-sizing:border-box}button{appearance:none;margin:0;text-transform:none;letter-spacing:normal}img{max-width:100%}button:focus-visible{outline:3px solid #168b43;outline-offset:3px}';
        root.appendChild(style);
        return root;
    }

    function openBooking(tourId, partnerToken) {
        var bookingUrl = new URL('https://turburo-kazan.ru/managers/zapis-na-ekskursiyu-user.php');
        bookingUrl.searchParams.set('edit', 'Y');
        bookingUrl.searchParams.set('form-ex-iframe', 'Y');
        bookingUrl.searchParams.set('widget', 'Y');
        bookingUrl.searchParams.set('ex', tourId);
        bookingUrl.searchParams.set('partner', partnerToken);

        var overlay = document.createElement('div');
        overlay.setAttribute('role', 'dialog');
        overlay.setAttribute('aria-modal', 'true');
        overlay.style.cssText = 'position:fixed;z-index:2147483647;inset:0;display:flex;align-items:flex-start;justify-content:center;padding:18px;background:rgba(9,15,22,.72);backdrop-filter:blur(4px);box-sizing:border-box;overflow:auto;';

        var dialog = document.createElement('div');
        dialog.style.cssText = 'position:relative;flex:0 0 auto;width:min(760px,100%);height:680px;overflow:hidden;border-radius:22px;background:#fff;box-shadow:0 28px 90px rgba(0,0,0,.38);';

        var bookingFrame = document.createElement('iframe');
        bookingFrame.src = bookingUrl.toString();
        bookingFrame.title = 'Бронирование экскурсии';
        bookingFrame.setAttribute('scrolling', 'no');
        bookingFrame.style.cssText = 'display:block;width:100%;height:100%;border:0;background:#f6f8fb;';

        var close = document.createElement('button');
        close.type = 'button';
        close.setAttribute('aria-label', 'Закрыть');
        close.textContent = '×';
        close.style.cssText = 'position:absolute;z-index:2;top:14px;right:14px;width:40px;height:40px;border:0;border-radius:50%;background:#17212b;color:#fff;font:300 28px/1 Arial;cursor:pointer;box-shadow:0 5px 16px rgba(0,0,0,.22);';

        var closeTimer = 0;

        function closeBooking() {
            window.clearTimeout(closeTimer);
            window.removeEventListener('keydown', onKeydown);
            window.removeEventListener('message', onBookingMessage);
            document.documentElement.style.overflow = '';
            overlay.parentNode && overlay.parentNode.removeChild(overlay);
        }
        function onKeydown(event) {
            if (event.key === 'Escape') closeBooking();
        }
        function onBookingMessage(event) {
            if (event.origin !== bookingUrl.origin || event.source !== bookingFrame.contentWindow) return;
            if (closeTimer) return;
            if (event.data && event.data.type === 'tatturist-booking-success') {
                var confirmation = document.createElement('p');
                confirmation.className = 'tatturist-booking-confirmation';
                confirmation.setAttribute('role', 'status');
                confirmation.textContent = event.data.message || 'Ваша заявка принята. Мы свяжемся с вами выбранным способом.';
                confirmation.style.cssText = 'margin:0;padding:20px 68px 20px 22px;color:#173f2d;background:#eff8f1;font:16px/1.5 Arial,sans-serif;';
                bookingFrame.style.display = 'none';
                dialog.style.width = 'min(640px,100%)';
                dialog.style.height = 'auto';
                dialog.appendChild(confirmation);
                closeTimer = window.setTimeout(closeBooking, 4000);
                return;
            }
            if (!event.data || event.data.type !== 'tatturist-booking-height') return;
            var contentHeight = parseInt(event.data.height, 10);
            if (contentHeight >= 300 && contentHeight <= 3000) {
                dialog.style.height = contentHeight + 'px';
            }
        }

        close.addEventListener('click', closeBooking);
        overlay.addEventListener('click', function (event) {
            if (event.composedPath()[0] === overlay) closeBooking();
        });
        window.addEventListener('keydown', onKeydown);
        window.addEventListener('message', onBookingMessage);

        dialog.appendChild(bookingFrame);
        dialog.appendChild(close);
        isolatedContent(overlay).appendChild(dialog);
        document.body.appendChild(overlay);
        document.documentElement.style.overflow = 'hidden';
    }

    function openDetails(item) {
        if (!item || !item.ID) return;
        var photos = Array.isArray(item.GALLERY) && item.GALLERY.length ? item.GALLERY : (item.IMAGE ? [item.IMAGE] : []);
        var current = 0;
        var photoRequest = 0;
        var overlay = document.createElement('div');
        overlay.style.cssText = 'position:fixed;z-index:2147483646;inset:0;padding:18px;box-sizing:border-box;overflow:auto;background:rgba(9,15,22,.76);backdrop-filter:blur(4px);';
        var dialog = document.createElement('section');
        dialog.setAttribute('role', 'dialog');
        dialog.setAttribute('aria-modal', 'true');
        dialog.style.cssText = 'position:relative;width:min(920px,100%);margin:0 auto;border-radius:22px;overflow:hidden;background:#fff;color:#17212b;box-shadow:0 28px 90px rgba(0,0,0,.4);font-family:Inter,-apple-system,BlinkMacSystemFont,"Segoe UI",Arial,sans-serif;';
        var close = document.createElement('button');
        close.type = 'button'; close.textContent = '×'; close.setAttribute('aria-label', 'Закрыть');
        close.style.cssText = 'position:absolute;z-index:3;top:14px;right:14px;width:42px;height:42px;border:0;border-radius:50%;background:#17212b;color:#fff;font:300 29px/1 Arial;cursor:pointer;box-shadow:0 5px 16px rgba(0,0,0,.25);';
        var hero = document.createElement('div');
        hero.style.cssText = 'position:relative;aspect-ratio:16/9;max-height:500px;background:#e8edf0;overflow:hidden;touch-action:pan-y;';
        var image = document.createElement('img');
        image.alt = String(item.NAME || 'Экскурсия');
        image.style.cssText = 'position:absolute;inset:0;display:block;width:100%;height:100%;object-fit:contain;';
        hero.appendChild(image);
        var prev = document.createElement('button'); var next = document.createElement('button');
        [[prev,'‹','left:16px'],[next,'›','right:16px']].forEach(function (entry) {
            entry[0].type='button'; entry[0].textContent=entry[1]; entry[0].style.cssText='position:absolute;top:50%;'+entry[2]+';transform:translateY(-50%);width:44px;height:44px;border:0;border-radius:50%;background:rgba(10,18,24,.72);color:#fff;font:34px/1 Arial;cursor:pointer;'; hero.appendChild(entry[0]);
        });
        var counter = document.createElement('span');
        counter.style.cssText='position:absolute;left:16px;bottom:14px;padding:6px 10px;border-radius:999px;background:rgba(10,18,24,.72);color:#fff;font-size:12px;font-weight:800;'; hero.appendChild(counter);
        function showPhoto(index) {
            if (!photos.length) { image.removeAttribute('src'); prev.style.display=next.style.display=counter.style.display='none'; return; }
            current = (index + photos.length) % photos.length;
            var request = ++photoRequest;
            image.style.opacity = '0';
            image.onload = function () { if (request === photoRequest) image.style.opacity = '1'; };
            image.onerror = function () { if (request === photoRequest) { image.style.opacity = '0'; counter.textContent = 'Фото недоступно · ' + (current + 1) + ' / ' + photos.length; } };
            image.src = new URL(photos[current], widgetOrigin).toString();
            if (image.complete && image.naturalWidth) image.style.opacity = '1';
            counter.textContent = (current + 1) + ' / ' + photos.length;
            prev.style.display = next.style.display = photos.length > 1 ? 'block' : 'none';
        }
        prev.setAttribute('aria-label','Предыдущее фото');next.setAttribute('aria-label','Следующее фото');
        var touchStartX = null;
        hero.addEventListener('touchstart', function(e){if(e.touches.length===1)touchStartX=e.touches[0].clientX;},{passive:true});
        hero.addEventListener('touchend', function(e){if(touchStartX===null)return;var dx=e.changedTouches[0].clientX-touchStartX;touchStartX=null;if(Math.abs(dx)>45)showPhoto(current+(dx<0?1:-1));},{passive:true});
        prev.onclick=function(){showPhoto(current-1);}; next.onclick=function(){showPhoto(current+1);}; showPhoto(0);
        var topActions=document.createElement('div');topActions.style.cssText='position:sticky;z-index:4;top:0;display:flex;align-items:center;gap:12px;padding:14px 66px 14px 18px;background:rgba(255,255,255,.96);border-bottom:1px solid #e5e9ed;backdrop-filter:blur(9px);';
        var topBack=document.createElement('button');topBack.type='button';topBack.textContent='← Назад к экскурсиям';topBack.style.cssText='border:1px solid #d7e0e5;border-radius:11px;padding:12px 17px;background:#f1f5f7;color:#26343e;font-size:14px;font-weight:800;cursor:pointer;';topActions.appendChild(topBack);
        var content = document.createElement('div'); content.style.cssText='padding:26px 30px 30px;';
        var titleRow=document.createElement('div');titleRow.style.cssText='display:flex;flex-wrap:wrap;align-items:center;justify-content:space-between;gap:14px;margin:0 0 14px;';
        var title = document.createElement('h2'); title.textContent=String(item.NAME||'Экскурсия'); title.style.cssText='flex:1 1 520px;margin:0;font-size:clamp(24px,4vw,34px);line-height:1.15;'; titleRow.appendChild(title);
        var titleBook=document.createElement('button');titleBook.type='button';titleBook.textContent='Забронировать';titleBook.style.cssText='flex:0 0 auto;border:0;border-radius:11px;padding:14px 22px;background:#168b43;color:#fff;font-size:15px;font-weight:850;cursor:pointer;box-shadow:0 8px 18px rgba(22,139,67,.22);';titleRow.appendChild(titleBook);content.appendChild(titleRow);
        var meta = document.createElement('div'); meta.style.cssText='display:flex;flex-wrap:wrap;gap:8px;margin-bottom:18px;';
        [item.DURATION,item.TYPE,item.DATES].forEach(function(value){if(!value)return;var chip=document.createElement('span');chip.textContent=String(value);chip.style.cssText='padding:7px 10px;border-radius:8px;background:#eef5ff;color:#075fae;font-size:13px;font-weight:750;';meta.appendChild(chip);}); content.appendChild(meta);
        var description = document.createElement('p'); description.textContent=String(item.DETAIL_TEXT||item.TEXT||'Подробности экскурсии уточняйте при бронировании.'); description.style.cssText='margin:0 0 22px;color:#4d5966;font-size:15px;line-height:1.65;white-space:pre-line;'; content.appendChild(description);
        var infoGrid=document.createElement('div');infoGrid.style.cssText='display:grid;grid-template-columns:repeat(auto-fit,minmax(min(260px,100%),1fr));gap:14px;margin:0 0 24px;';
        var priceCard=document.createElement('section');priceCard.style.cssText='padding:20px;border:1px solid #dce6df;border-radius:15px;background:#f7faf8;';
        var priceTitle=document.createElement('h3');priceTitle.textContent='Стоимость и бронирование';priceTitle.style.cssText='margin:0 0 14px;font-size:19px;line-height:1.25;';priceCard.appendChild(priceTitle);
        var priceRows=Array.isArray(item.PRICES)?item.PRICES:[];
        if(priceRows.length){
            priceRows.forEach(function(row,index){var line=document.createElement('div');line.style.cssText='display:flex;flex-wrap:wrap;align-items:baseline;justify-content:space-between;gap:6px;padding:'+(index?'9px 0 0':'0')+';border-top:'+(index?'1px solid #e2e9e4':'0')+';margin-top:'+(index?'9px':'0')+';';var label=document.createElement('span');label.textContent=String(row.LABEL||'Стоимость');label.style.cssText='color:#52605a;font-size:14px;line-height:1.4;';var value=document.createElement('strong');value.textContent=String(row.VALUE||'');value.style.cssText='color:'+(index===priceRows.length-1?'#8d3030':'#17212b')+';font-size:'+(index===0?'21px':'16px')+';';line.appendChild(label);line.appendChild(value);priceCard.appendChild(line);});
        }else{var fallbackPrice=document.createElement('strong');fallbackPrice.textContent=String(item.PRICE||'Уточнить стоимость');fallbackPrice.style.cssText='display:block;font-size:21px;';priceCard.appendChild(fallbackPrice);}
        var payment=document.createElement('div');payment.style.cssText='margin-top:15px;padding-top:13px;border-top:1px solid #dce6df;color:#425049;font-size:13px;line-height:1.55;';['Оплата — перед началом экскурсии','Необходима предварительная бронь','В некоторых случаях может потребоваться предоплата'].forEach(function(text){var row=document.createElement('div');row.textContent=text;payment.appendChild(row);});priceCard.appendChild(payment);
        infoGrid.appendChild(priceCard);
        if(item.DURATION||item.DEPARTURE||item.REACH||item.SLIDER_DESC){
            var schedule=document.createElement('section');schedule.style.cssText='padding:20px;border:1px solid #dce5ec;border-radius:15px;background:#f7faff;';var scheduleTitle=document.createElement('h3');scheduleTitle.textContent='Расписание и место';scheduleTitle.style.cssText='margin:0 0 14px;font-size:19px;line-height:1.25;';schedule.appendChild(scheduleTitle);
            function addFact(label,value,pin){if(!value)return;var fact=document.createElement('div');fact.style.cssText='padding:10px 0;border-top:1px solid #e1e8ee;color:#3f4b55;font-size:14px;line-height:1.55;white-space:pre-line;';var factLabel=document.createElement('strong');factLabel.textContent=label+': ';factLabel.style.color='#17212b';if(pin){var marker=document.createElement('span');marker.textContent='●';marker.style.cssText='color:#68b9ff;margin-right:7px;';fact.appendChild(marker);}fact.appendChild(factLabel);fact.appendChild(document.createTextNode(String(value)));schedule.appendChild(fact);}
            addFact('Длительность',[item.DURATION,item.DURATION_MORE].filter(Boolean).join(' '),false);addFact('Дни отправления',item.DEPARTURE,true);addFact('Как доехать',item.REACH,true);addFact('Дополнительно',item.SLIDER_DESC,false);infoGrid.appendChild(schedule);
        }
        content.appendChild(infoGrid);
        if (item.PROGRAM) {
            var program = document.createElement('section'); program.style.cssText='margin:4px 0 24px;padding:22px 24px;border:1px solid #dfe8e2;border-left:5px solid #168b43;border-radius:14px;background:#f7faf8;';
            var programTitle = document.createElement('h3'); programTitle.textContent='Программа'; programTitle.style.cssText='margin:0 0 13px;color:#17212b;font-size:22px;line-height:1.25;'; program.appendChild(programTitle);
            var programText = document.createElement('div');programText.style.cssText='color:#3f4a44;font-size:15px;line-height:1.65;';
            String(item.PROGRAM).split(/\n+/).filter(function(line){return line.trim();}).forEach(function(line,index){var clean=line.trim();var row=document.createElement('div');if(index<2||/:$/.test(clean)){row.textContent=clean;row.style.cssText='margin:0 0 10px;font-weight:'+(/:$/.test(clean)?'750':'400')+';';}else{row.style.cssText='display:grid;grid-template-columns:18px 1fr;gap:7px;margin:0 0 7px;';var pin=document.createElement('span');pin.setAttribute('aria-hidden','true');pin.innerHTML='<svg viewBox="0 0 24 24" width="17" height="17"><path fill="#69b9ff" d="M12 2a7 7 0 0 0-7 7c0 5.1 7 13 7 13s7-7.9 7-13a7 7 0 0 0-7-7zm0 9.5A2.5 2.5 0 1 1 12 6a2.5 2.5 0 0 1 0 5.5z"/></svg>';var text=document.createElement('span');text.textContent=clean;row.appendChild(pin);row.appendChild(text);}programText.appendChild(row);});program.appendChild(programText);
            content.appendChild(program);
        }
        var footer=document.createElement('div');footer.style.cssText='display:flex;flex-wrap:wrap;align-items:center;justify-content:space-between;gap:14px;padding-top:18px;border-top:1px solid #e5e9ed;';
        var bottomBack=document.createElement('button');bottomBack.type='button';bottomBack.textContent='← Назад к экскурсиям';bottomBack.style.cssText='border:1px solid #d7e0e5;border-radius:11px;padding:13px 18px;background:#f1f5f7;color:#26343e;font-size:14px;font-weight:800;cursor:pointer;';footer.appendChild(bottomBack);
        var price=document.createElement('strong');price.textContent=String(item.PRICE||'Уточнить стоимость');price.style.cssText='font-size:22px;margin-left:auto;';footer.appendChild(price);
        var book=document.createElement('button');book.type='button';book.textContent='Забронировать';book.style.cssText='border:0;border-radius:11px;padding:14px 22px;background:#168b43;color:#fff;font-size:15px;font-weight:850;cursor:pointer;box-shadow:0 8px 18px rgba(22,139,67,.22);';footer.appendChild(book);content.appendChild(footer);
        function closeDetails(){window.removeEventListener('keydown',onKey);document.documentElement.style.overflow='';overlay.remove();}
        function onKey(event){if(event.key==='Escape')closeDetails();if(event.key==='ArrowLeft')showPhoto(current-1);if(event.key==='ArrowRight')showPhoto(current+1);}
        function bookTour(){closeDetails();openBooking(item.ID,partner);}
        close.onclick=closeDetails;topBack.onclick=closeDetails;bottomBack.onclick=closeDetails;overlay.onclick=function(event){if(event.composedPath()[0]===overlay)closeDetails();};titleBook.onclick=bookTour;book.onclick=bookTour;window.addEventListener('keydown',onKey);
        topActions.appendChild(close);dialog.appendChild(topActions);dialog.appendChild(hero);dialog.appendChild(content);isolatedContent(overlay).appendChild(dialog);document.body.appendChild(overlay);document.documentElement.style.overflow='hidden';
    }

    window.addEventListener('message', function (event) {
        if (event.source !== frame.contentWindow || (event.origin !== widgetOrigin && event.origin !== 'https://tatturist.ru')) return;
        if (!event.data) return;

        if (event.data.type === 'tatturist-widget-open-booking') {
            openBooking(parseInt(event.data.tour, 10), String(event.data.partner || partner));
            return;
        }
        if (event.data.type === 'tatturist-widget-open-details') {
            openDetails(event.data.item);
            return;
        }

        if (event.data.type !== 'tatturist-widget-height') return;

        var height = parseInt(event.data.height, 10);
        // На телефоне карточки идут в одну колонку, поэтому полный каталог
        // может быть значительно выше десктопной версии.
        if (height >= 200 && height <= 100000) {
            frame.style.height = height + 'px';
        }
    });
}());
