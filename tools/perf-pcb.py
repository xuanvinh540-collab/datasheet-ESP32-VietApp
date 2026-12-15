import sys, statistics
from playwright.sync_api import sync_playwright
port=sys.argv[1]; hover = len(sys.argv)>2
res=[]
with sync_playwright() as p:
    b = p.chromium.launch(channel="msedge")
    for i in range(3):
        ctx = b.new_context(viewport={"width":1440,"height":900}); pg = ctx.new_page()
        cdp = ctx.new_cdp_session(pg); cdp.send("Network.enable")
        cdp.send("Network.emulateNetworkConditions", {"offline":False,"latency":40,"downloadThroughput":10e6/8,"uploadThroughput":5e6/8})
        pg.add_init_script("try{localStorage.setItem('skin9','figma')}catch(e){}" + ("" if hover else ";Object.defineProperty(navigator,'connection',{value:{saveData:true}})"))
        pg.goto(f"http://localhost:{port}/#build"); pg.wait_for_timeout(1500)
        pg.evaluate("APP.toWiring('wire')"); pg.wait_for_timeout(4000)
        t = pg.evaluate("""async () => { const t0=performance.now(); FX.go('pcb');
          while(!(window.PCBLAB && document.querySelector('#plStage svg, #plStage canvas'))) { await new Promise(r=>setTimeout(r,20)); if(performance.now()-t0>20000) break; }
          return Math.round(performance.now()-t0); }""")
        res.append(t); ctx.close()
    b.close()
print("open PCB ms:", res, "median", statistics.median(res))
