(async ()=>{
    const $ = (selector) => document.querySelector(selector);
    let code = null;
    let timer = null;
    const mainDiv = document.createElement('div');
    const prI = await chrome.storage.local.get('partner');
    console.log(prI);
    
    if(!prI.partner?.code){
        showCode();
    }
    else if(!prI.partner?.tl){
        code = prI.partner.code;
        tl();
    }else{
        console.log('Code and TL');
        createChooseSite();
    }

    async function createChooseSite(){
        const ghUrl = 'https://raw.githubusercontent.com/AJT4X/iconSitesTradeProject/refs/heads/main/';
        const mainDiv = document.createElement('div');
        mainDiv.id = 'mainDiv';
        const configData = await chrome.storage.local.get('config');
        const config = configData.config || {};

    
        for(const [key,value] of Object.entries(config)){
            const aDiv = document.createElement('a');
            aDiv.id = 'aDiv';
            aDiv.target = '_blank';
            aDiv.href = value.ref || value.url || `https://${value.site}`;
            aDiv.innerHTML = `<img id='imageSite' src='${ghUrl}${key}.ico'>`;
            mainDiv.append(aDiv);
        };


        document.body.append(mainDiv);
        const helpDiv = document.createElement('div');
        helpDiv.id = 'helpDiv';
        
        const getCofngiB = document.createElement('button');
        const checkConfigB = document.createElement('button');

        const tradeStatusP = document.createElement('button');
        const AutoButton = document.createElement('button');

        getCofngiB.id = 'getConfig';
        checkConfigB.id = 'checkConfig';
        tradeStatusP.id = 'tradeStatusP';
        AutoButton.id = 'AutoButton';
        getCofngiB.textContent = 'Get config';
        tradeStatusP.textContent = 'Change Trade Show';
        checkConfigB.textContent = 'Check Config';
        AutoButton.textContent = 'Auto';

        getCofngiB.classList.add('configButtons');
        checkConfigB.classList.add('configButtons');
        tradeStatusP.classList.add('configButtons');
        AutoButton.classList.add('configButtons');
        
        tradeStatusP.title = 'Hide the trade offer display on the website';


        AutoButton.onclick=async ()=>{
            AutoButtonFunc();
        };
        tradeStatusP.onclick = async () =>{
            const partner = await chrome.storage.local.get('partner');
            console.log(partner);
            const code = partner.partner.code;
            if(code){

                fetch(`https://cs2trade.xyz/api/tradeInvise?code=${encodeURIComponent(code)}`).then(async response=>{
                    const statusB = $('#tradeStatusP');
                    const rsp = await response.json();
                    if(rsp.status){
                        statusB.textContent = 'ON';
                    }else{
                        statusB.textContent = 'OFF';
                    }
                })
            }
            
        }
        helpDiv.append(getCofngiB,checkConfigB,tradeStatusP,AutoButton);
        document.body.append(helpDiv);
        getCofngiB.onclick = async () => {
            getCofngiB.style.color = 'gray';
            try {
                const response = await chrome.runtime.sendMessage({
                    action: 'GET_CONFIG_B'
                });
                console.log(response,'RPS');
                if (!response?.success) {
                    getCofngiB.style.color = 'red';
                    return;
                }

                getCofngiB.style.color = 'green';

            } catch (err) {
                getCofngiB.style.color = 'red';
                console.error(err);
            }
        };

        checkConfigB.onclick = async () => {
            const config = await chrome.storage.local.get('config');
            // берем конфиг - ,преобразуем в json , обьект (функция) , кол-во отступов
            const json = config.config
                ? JSON.stringify(config.config, null, 4)
                : 'Config not found';
            //htmk заготовка 
            const html = `
                <!DOCTYPE html>
                <html>
                <head>
                    <meta charset="UTF-8">
                    <title>O.P.H Config</title>
                    <style>
                        body {
                            background: #1e1e1e;
                            color: #d4d4d4;
                            padding: 20px;
                            font-family: Consolas, monospace;
                        }

                        pre {
                            white-space: pre-wrap;
                            overflow-wrap: anywhere;
                            font-size: 14px;
                            line-height: 1.5;
                        }
                    </style>
                </head>
                <body>
                    <h2>O.P.H Configuration</h2>
                    <pre>${escapeHtml(json)}</pre>
                </body>
                </html>
            `;
            //созд обьект blob (содержит байты) type: 'text/html' - тип для баруезра
            // блоб позволяет обойти надобность создания файла , создает его времено в памяти для работы в 
            //контексте браузера своего рода вирт. файл
            const blob = new Blob([html], { type: 'text/html' });
            //создаем url для blob
            const url = URL.createObjectURL(blob);
            // открываем
            await chrome.tabs.create({ url });
            //удаляем блоб
            chrome.tabs.onRemoved.addListener(function listener(tabId) {
            if (tabId === tab.id) {
                URL.revokeObjectURL(url);
                chrome.tabs.onRemoved.removeListener(listener);
            }
        });
        };

        // чиста елементов ,привод к тексту
        function escapeHtml(text) {
            return text.replace(/[&<>"']/g, char => ({
                '&': '&amp;',
                '<': '&lt;',
                '>': '&gt;',
                '"': '&quot;',
                "'": '&#039;'
            })[char]);
        }

    };
    function showCode(){
        mainDiv.innerHTML = `<div id='setCode'>
            <span id='spanText'>Set code:</span>
            <input id='partnerCode'></input>
            </div>`;
            document.body.append(mainDiv);

            $('#partnerCode').addEventListener('input',(el)=>{
                clearTimeout(timer);
                timer = setTimeout(async ()=>{
                    code = el.target.value;
                    fetch(`https://cs2trade.xyz/api/checkCode?code=${encodeURIComponent(code)}`,{
                        method: "GET",

                    }).then(async response=>{
                        
                        const rs = await response.json();
                        if(rs.status==='ok'){
                            $('#partnerCode').remove();
                            $('#spanText').textContent = 'Code: ' + code + ' loyal';
                            await chrome.storage.local.set({['partner'] : {"code" : code}});
                            setTimeout(()=>{
                                tl();
                            },1200);
                            
                        }else{
                            $('#spanText').textContent = 'Code: ' + code + ' no valid';
                        }

                    })
                },1000);
        });
    }

    function tl(){
            mainDiv.innerHTML = `<div id='setCode'>
                <span id='spanText'>Trade link:</span>
                <input id='tradelink'></input>
            </div>`;
            document.body.append(mainDiv);
            $('#tradelink').addEventListener('input',(el)=>{
                clearTimeout(timer);
                timer = setTimeout(async()=>{
                    fetch(`https://cs2trade.xyz/api/saveTL?tl=${encodeURIComponent(el.target.value)}&code=${encodeURIComponent(code)}`,{
                        method: 'POST'
                    });
                    await chrome.storage.local.set({
                        ['partner']:{
                            ...prI.partner,
                            tl: el.target.value
                        }
                    })
                },1000);
            });
        }
        

})();

function AutoButtonFunc(){
    try{
        console.log('auto');
        const response = chrome.runtime.sendMessage({
                action: 'AUTO'
            });
    }catch(err){
        console.log(err);
    }
    
}

async function createGui(){
    try{
        const config = await chrome.storage.local.get('config');
        if(config){
            
        }
    }catch(err){
        console.log('Func [createGui] ',err);
    }
}