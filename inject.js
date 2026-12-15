(()=>{
    console.log('inject');
    if(window.__priceCollectorInstalledStatus) return;
    window.__priceCollectorInstalledStatus = true;

    const originalFetch = window.fetch;

    window.fetch = async function (...args) {
        const response = await originalFetch.apply(this,args);
        console.log(response);
        try{
            const request = args[0];
            const url = new URL(request instanceof Request ? request.url : request, location.href).href;
            const requestUrl = new URL(url,window.location.origin);

            const contentType = response.headers.get('content-type') || "";

            if(contentType.includes('application/json')){
                
                response.clone().json().then(data=>{
                    const result = {
                        data: data,
                        url : url,
                        body: args[1]?.body ?? null
                    };
                    console.log(result);
                    window.postMessage({
                        source: "OPH_SCRIPT",
                        type: 'LOG_pars',
                        value: result
                    },window.location.origin);
                });
            }


        }catch(err){
            console.log(err)
        }
        return response;
    }
})();

(() => {
    const originalOpen = XMLHttpRequest.prototype.open;
    const originalSend = XMLHttpRequest.prototype.send;

    XMLHttpRequest.prototype.open = function (method, url, ...args) {
        this.__oph_url = new URL(url, window.location.href).href;
        return originalOpen.call(this, method, url, ...args);
    };

    XMLHttpRequest.prototype.send = function (body) {
        this.addEventListener('load', function () {
            try {
                let data;
                console.log(this);
                const contentType = this.getResponseHeader('content-type') || '';
                console.log(contentType);
                if (contentType.includes('application/json') || contentType.includes('text/html')){
                    console.log('TYPE');

                    if(contentType.includes('application/json')){
                        data = JSON.parse(this.response);
                    }else{
                        data = JSON.parse(this.responseText);
                    }

                    const result = {
                        url: this.__oph_url,
                        body: body ?? null,
                        data: data
                    };

                    console.log('[OPH XHR]', result);

                    window.postMessage({
                        source: 'OPH_SCRIPT',
                        type: 'LOG_pars',
                        value: result
                    }, window.location.origin);
                }
            } catch (err) {
                console.error('[OPH XHR]', err);
            }
        });

        return originalSend.call(this, body);
    };
})();
