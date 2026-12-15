let configResponse  = null;

chrome.runtime.sendMessage(
    
    {action : "GET_CONFIG"},
    (response)=>{
        if(chrome.runtime.lastError){
            console.error(chrome.runtime.lastError.message);
            return;
        }
        if(!response?.success){
            console.error('[OPH] Config not received');
            return;
        }
        configResponse = response.config.config;

    }
    
);

window.addEventListener('message',(event)=>{
    if(event.data?.source !== 'OPH_SCRIPT') return;
    const data = event.data.value;
    logWork(data);
})



function logWork(data){
    try{
        console.log('DATA');
        
        let domainSite = null;
        const itemNameDetected = new Set();
        let log_send = [];
        const url = data.url;
        const json = data.data;
        let StatusSend = null;

        for (const [siteName,siteValue] of Object.entries(configResponse)){
            
            if(url.includes(siteValue.site)){
                console.log(url, siteValue.site);
                console.log('URL INCLUIDE');
                let log =json;
                console.log(log);
                for (const key of siteValue.response){
                    if(key==='*'){
                        StatusSend = true;
                        log_send = [log];
                        break;
                    }else{
                        
                        log = log?.[key];
                    }
                    
                }
                console.log(log,'log');

                if(log || StatusSend){
                    const inventory_api = siteValue['inventory_api'];
                    let domainStatus = {};
                    for(const [domain,domainValue] of Object.entries(inventory_api)){
                        console.log(domainValue['url'],url);
                        if(url.includes(domainValue['url'])){
                            console.log('API INCLUDE');
                            domainStatus['url'] = true;
                            let enpointsCheck = null;
                            if(domainValue['body']){
                                enpointsCheck = domainValue['body'];
                                for(const [key,value] of Object.entries(domainValue['body'])){
                                    let requestBody = data.body;
                                    console.log('BODY',requestBody);
                                    if(typeof requestBody === 'string'){
                                        requestBody = JSON.parse(requestBody)
                                    };
                                    if(requestBody?.[key] === value){
                                        domainStatus['body'] = true;
                                    }else{
                                        domainStatus['body'] = false;
                                    }
                                }
                            };

                            if(domainValue['params']){
                                console.log('params');
                                const urlParams = new URL(url).searchParams;
                                enpointsCheck = domainValue['params'];
                                for(const [key,value] of Object.entries(domainValue['params'])){
                                    if(urlParams.get(key) === value){
                                        domainStatus['params'] = true;
                                    }else{
                                        domainStatus['params'] = false;
                                    }
                                }
                                console.log(domainStatus);
                            }
                            console.log('1',domainStatus);
                            const isValidDomain = Object.values(domainStatus).every(
                                value=> value === true
                            );
                            if(isValidDomain){
                                domainSite = domain;

                                if(siteName && domainSite){
                                    if(StatusSend === null){

                                        log.forEach(rowLog=>{
                                            const item = {};
                                            for (const row of siteValue.log_keys_send){
                                                for (const[key,value] of Object.entries(row)){
                                                    let key_check = rowLog;
                                                    for (const key_get of value){
                                                        key_check = key_check?.[key_get];
                                                        if(key==='n'){
                                                            if(itemNameDetected.has(key_check)){
                                                                return;
                                                            }
                                                            itemNameDetected.add(key_check);
                                                        }
                                                        
                                                        item[key] = key_check;
                                                    }
                                                    if(key==='f'){
                                                        if(key_check) {
                                                            
                                                            key_check = Number(key_check).toFixed(3);
                                                            
                                                        }
                                                    }
                                                    item[key] = key_check;   
                                                    if(key_check === undefined || key_check === null){
                                                        continue;
                                                    }
                                                }
                                            }
                                            log_send.push(item);
                                        });
                                    }
                                    

                                    if(siteName && domain && (log_send.length> 0 || StatusSend)){

                                        const logSend = {
                                            siteName,
                                            domain,
                                            log_send
                                        }
                                        chrome.runtime.sendMessage(
                                            {action : "sendLog",data:logSend},
                                            (response)=>{
                                                if(chrome.runtime.lastError){
                                                    console.error(chrome.runtime.lastError.message);
                                                    return;
                                                }
                                                if(!response?.success){
                                                    console.error('[OPH] Config not received');
                                                    return;
                                                }
                                            }
                                    );
                                    }
                                }
                            }
                        }
                    }
                
                }
            }
        }

    }catch(err){
        console.error('Func [logWork] ',err);
    }
}

