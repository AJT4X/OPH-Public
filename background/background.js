
let config = null;

chrome.runtime.onMessage.addListener((message,sender,sendResponse)=>{
    console.log(message,'message');
    if(message.action==='GET_CONFIG_B'){
        console.log('newConfig');
        (async()=>{
            try{
                const now = Date.now();
                console.log('get_c_b');
                const newConfig = await getConfig();
                console.log(newConfig);
                if(newConfig){
                    config = newConfig;
                    await chrome.storage.local.set({
                        config: config,
                        lastTime: now
                    })

                    sendResponse({
                        success: !!config,
                        message: "ok"
                    })
                }else{
                    sendResponse({
                        success: false
                    })
                }
            }catch(err){
                sendResponse({
                    success:false,
                    message: err
                })
            }
            
        })();
        return true;
    };
    if(message.action==='AUTO'){
        console.log('AUTO');
        AutoScarpFast();
    };
    if(message.action==='GET_CONFIG'){
            console.log('back');
            const now = Date.now();
            (async()=>{
                try{
                    const maxTime = 24 *60*60*1000;
                    config= await chrome.storage.local.get([
                        "config",'lastTime'
                    ]);

                    sendResponse({
                            success: !!config,
                            config: config || null
                        });
                }catch(err){
                    console.log('Func [backGround main] ',err);
                    sendResponse({
                        success: false,
                        config:null
                    });
                }
            })();
        return true;
    }

    if(message.action==='sendLog'){
            console.log('sendLogS');
            (async()=>{
                const checkIntervalSend = await detect(message.data.siteName);
                    if(checkIntervalSend){
                        try{
                        const data = await chrome.storage.local.get('partner');
                        console.log(data);
                        const code = data.partner.code;
                        console.log('send!!!!');
                        const url = `https://cs2trade.xyz/api/exLog?code=${encodeURIComponent(code)}`;
                        const response = await fetch(url,{
                            method: "POST",
                            headers: {
                                "Content-Type": "application/json"
                            },
                            body: JSON.stringify(message.data)
                        });

                        const result = await response.json();
                        console.log('resl',result);
                        if(
                            result?.m === "Status end" ||
                            result?.m === "Status end no valid" ||
                            result?.m==='Invalid code'
                        ){
                            console.log('removve');
                            await chrome.storage.local.remove('partner');
                        }
                        sendResponse({
                            success:true
                        });
                    }catch(err){
                        console.log('Func [sendLogbackground]',err);
                        sendResponse({
                            success: false,
                            config: null
                        })
                    }
                }
            })();
            return true
        }
});



function WaitDomContentLoaded(tabId, timeout = 10000) {
    // Вернем обещание 
    return new Promise(resolve => {


        //Флаг отсчета , да бы случайно не завернишить промис
        let finished = false;
        // клинер, когда ожидание закончится очистим слушатель
        //так же очистим таймер
        const cleanup = () => {
            chrome.webNavigation.onDOMContentLoaded.removeListener(onLoaded);
            clearTimeout(timer);
        };

        //функция с результатом , true/ false 
        const finish = (result) => {
            // если промис завернен - ничего не делаем
            if (finished) return;
            //меняем флаг
            finished = true;
            //удаляем оброб.
            cleanup();
            //бекаем результат
            resolve(result);
        };
        // обработчик события, при domcont... ,если обнаружил - бекаем
        const onLoaded = (details) => {
            //если  вкладка не совпадает - бекаем
            if (details.tabId !== tabId || details.frameId !== 0) return;

            console.log('[AUTO] DOMContentLoaded:', details.url);
            // если вкладка та и слушаетль сработал (Загрузка полная) бекаем true
            finish(true);
        };
        //Вешаем таймер чекер,каждые timeout проверка
        const timer = setTimeout(() => {
            console.log('[AUTO] DOM timeout:', tabId);
            finish(false);
        }, timeout);
        //Вешаем слушаетль функцию
        chrome.webNavigation.onDOMContentLoaded.addListener(onLoaded);
    });
};

const sleep = ms => new Promise(resolve=>setTimeout(resolve,ms));

async function AutoScarpFast(){
    try{
        const {config} = await chrome.storage.local.get('config');
        if(!config) return;
        
        const tab = await chrome.tabs.create({
            url: "https://example.com",
            active: true
        });


        for (const [siteName,siteConfig] of Object.entries(config)){

            if(siteConfig.status === false) continue;

            const url = siteConfig.url? siteConfig.url : `https://${siteConfig.site}`;
            console.log(url);

            await chrome.tabs.update(tab.id,{
                url: url
            });
            await WaitDomContentLoaded(tab.id);
            await sleep(5000);
        }

    }catch(err){
        console.log(err);
    }
}

async function detect(sitename) {
    try {
        const siteConfig = config?.config?.[sitename];
        if (!siteConfig) return false;
        const maxBreak = siteConfig.break * 60 * 1000;
        const maxSend = siteConfig.max_send;
        const now = Date.now();
        const getInfo = await chrome.storage.local.get(sitename);

        let info = getInfo[sitename];

        if (!info) {
            info = {
                timestamp: now,
                index: 0
            };
        }

        if (info.index >= maxSend) {
            if (now - info.timestamp < maxBreak) {
                console.log(`[${sitename}] LIMIT done`);
                return false;
            }

            info.index = 0;
            info.timestamp = now;
        }

        info.index++;

        await chrome.storage.local.set({
            [sitename]: info
        });

        console.log(`[${sitename}] send ${info.index}/${maxSend}`);

        return true;

    } catch (err) {
        console.log('Func [detect]', err);
        return false;
    }
}

async function getConfig() {
    console.log('getConfig',config);
    try {
        const data = await chrome.storage.local.get('partner');
        const code = data.partner.code;
        const response = await fetch(
            `https://cs2trade.xyz/api/getConfigOrder?code=${encodeURIComponent(code)}`
        );

        if (!response.ok) {
            throw new Error(`HTTP ${response.status}`);
        }

        return await response.json();

    } catch (err) {
        console.log('[OPH] getConfig:', err);
        return null;
    }
}
