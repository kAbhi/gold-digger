# gold-digger

Source - 1: IBJA - https://ibjarates.com/
Source - 2: Bhima Gold - https://www.bhimagold.com/gold-rates
Source - 3: Kalyan Jewellers - the data shows up in API calls - curl below:
<!-- curl --url 'https://www.kalyanjewellers.net/kalyan_gold_rates/ajax/get_rate' \
  -H 'accept: application/json, text/javascript, */*; q=0.01' \
  -H 'accept-language: en-GB,en-US;q=0.9,en;q=0.8' \
  -H 'content-type: application/x-www-form-urlencoded; charset=UTF-8' \
  -b '_gcl_au=1.1.1222877374.1797503056; kj_initial_Source=utmcsr=google|utmcmd=organic|utmccn=(not set)|utmctr=(not provided); __utmzzses=1; _fbp=fb.1.1797503056034.75145219538249003; _ga=GA1.2.1628607653.1797503056; _gid=GA1.2.359010518.1797503056; _clck=1twkbiu%5E2%5Egc2%5E0%5E2542; _clsk=1twb1dv%5E1797503057595%5E1%5E1%5El.clarity.ms%2Fcollect; ci_session=hitg87mig5ulpl4f6i4gkcplroa0ciuo; _ga_4KWF6YY8NM=GS2.1.s1797503055$o1$g1$t1797503113$j2$l0$h0' \
  -H 'device-memory: 16' \
  -H 'downlink: 10' \
  -H 'dpr: 2' \
  -H 'ect: 4g' \
  -H 'origin: https://www.kalyanjewellers.net' \
  -H 'priority: u=1, i' \
  -H 'referer: https://www.kalyanjewellers.net/kalyan_gold_rates/gold-rate/todays-gold-rate-in-bangalore' \
  -H 'rtt: 100' \
  -H 'sec-ch-device-memory: 16' \
  -H 'sec-ch-dpr: 2' \
  -H 'sec-ch-ua: "Chromium";v="158", "Not.A/Brand";v="24", "Google Chrome";v="158"' \
  -H 'sec-ch-ua-mobile: ?0' \
  -H 'sec-ch-ua-platform: "macOS"' \
  -H 'sec-ch-viewport-height: 896' \
  -H 'sec-ch-viewport-width: 1091' \
  -H 'sec-fetch-dest: empty' \
  -H 'sec-fetch-mode: cors' \
  -H 'sec-fetch-site: same-origin' \
  -H 'user-agent: Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/158.0.0.0 Safari/537.36' \
  -H 'viewport-width: 1091' \
  -H 'x-requested-with: XMLHttpRequest' \
  --data-raw 'countryId=1&stateId=8&cityId=40' -->
Source - 4: Tanishq - https://www.tanishq.co.in/gold-rate.html
Source - 5: Dubai City of Gold - https://dubaicityofgold.com/ - rate is available inside a table called "Today's gold rate" and price is in AED so will need to convert it to INR using standard forex conversions like visa exchange rate website before we can compare it with other sources.
Visa exchange rate website - https://www.visa.co.in/support/consumer/travel-support/exchange-rate-calculator.html, the curl used is below -
<!-- curl --url 'https://www.visa.co.in/cmsapi/fx/rates?amount=1&fee=0&utcConvertedDate=12%2F17%2F2026&exchangedate=12%2F17%2F2026&fromCurr=INR&toCurr=AED' \
  -H 'accept: application/json, text/plain, */*' \
  -H 'accept-language: en-GB,en-US;q=0.9,en;q=0.8' \
  -b '_ga=GA1.1.1701841260.1796464691; _cs_c=0; _gcl_au=1.1.1209688026.1796464698; _fbp=fb.2.1796464698466.783148367380840238; wscrCookieConsent=1=true&2=true&3=true&4=true&5=true&visitor=077f5afd-00a3-4328-8893-8f5f5bc222c5&version=20261113-001&consent=explicit; _cfuvid=26dfiaZgzRvtfr2AAAop1kpVk8IPveX8uP1A2wPG3sQ-1797503510.451666-1.0.1.1-H4gqqMB9KmTo.p6ksfDjocKpWGoDdU0ROMM6afiGAO4; _cs_mk=0.8206034674487808_1797503511119; _cs_id=99ce56c5-077f-ab52-89df-ed680fa41581.1796464698.3.1797503511.1797503511.1.1830628698034.1.x; _cs_s=1.0.U.9.1797505361838; _ga_MFHD9HS65Z=GS2.1.s1797503511$o3$g0$t1797503574$j60$l0$h0; _ga_G2TCJ2YZS8=GS2.1.s1797503511$o3$g0$t1797503574$j60$l0$h0; utag_main=v_id:01a245a3c0080012564cb60f96cc05075005406d00b1f$_sn:3$_se:2%3Bexp-session$_ss:0%3Bexp-session$_st:1797505373984%3Bexp-session$ses_id:1797503510965%3Bexp-session$_pn:1%3Bexp-session$_prevpage:www.visa.co.in%2Fsupport%2Fconsumer%2Ftravel-support%2Fexchange-rate-calculator.html%3Bexp-1797507174020' \
  -H 'priority: u=1, i' \
  -H 'referer: https://www.visa.co.in/support/consumer/travel-support/exchange-rate-calculator.html' \
  -H 'sec-ch-ua: "Chromium";v="158", "Not.A/Brand";v="24", "Google Chrome";v="158"' \
  -H 'sec-ch-ua-mobile: ?0' \
  -H 'sec-ch-ua-platform: "macOS"' \
  -H 'sec-fetch-dest: empty' \
  -H 'sec-fetch-mode: cors' \
  -H 'sec-fetch-site: same-origin' \
  -H 'user-agent: Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/158.0.0.0 Safari/537.36' -->
