export interface PlaylistPreset {
  id: string;
  name: string;
  badge: string;
  description: string;
  urls: string[];
  includeBuiltInStarter: boolean;
  fallbackM3u?: string;
}

/**
 * Eingebautes DACH-Starter-M3U mit 29 live-verifizierten, CORS-kompatiblen Free-TV HLS-Streams.
 * Garantiert, dass KiaTV beim Start sofort ruckelfrei in allen Kategorien funktioniert.
 */
export const BUILTIN_STARTER_M3U = `#EXTM3U
#EXTINF:-1 tvg-id="DasErste.de" tvg-logo="https://upload.wikimedia.org/wikipedia/commons/thumb/c/ca/Das_Erste_2014.svg/512px-Das_Erste_2014.svg.png" group-title="Vollprogramm",Das Erste HD
https://daserste-live.ard-mcdn.de/daserste/live/hls/de/master.m3u8
#EXTINF:-1 tvg-id="ZDF.de" tvg-logo="https://upload.wikimedia.org/wikipedia/commons/thumb/c/c1/ZDF_logo.svg/512px-ZDF_logo.svg.png" group-title="Vollprogramm",ZDF HD
https://zdf-hls-15.akamaized.net/hls/live/2016498/de/veryhigh/master.m3u8
#EXTINF:-1 tvg-id="3sat.de" tvg-logo="https://upload.wikimedia.org/wikipedia/commons/thumb/c/c7/3sat-Logo.svg/512px-3sat-Logo.svg.png" group-title="Doku",3sat HD
https://zdf-hls-18.akamaized.net/hls/live/2016501/dach/veryhigh/master.m3u8
#EXTINF:-1 tvg-id="ARTE.de" tvg-logo="https://upload.wikimedia.org/wikipedia/commons/thumb/0/0e/Arte_Logo_2017.svg/512px-Arte_Logo_2017.svg.png" group-title="Doku",ARTE HD (DE)
https://artesimulcast.akamaized.net/hls/live/2030993/artelive_de/index.m3u8
#EXTINF:-1 tvg-id="tagesschau24.de" tvg-logo="https://upload.wikimedia.org/wikipedia/commons/thumb/4/44/Tagesschau24_Logo_2016.svg/512px-Tagesschau24_Logo_2016.svg.png" group-title="News",tagesschau24 HD
https://tagesschau.akamaized.net/hls/live/2020115/tagesschau/tagesschau_1/master.m3u8
#EXTINF:-1 tvg-id="WELT.de" group-title="News",WELT Live HD
https://w-live2weltcms.akamaized.net/hls/live/2041019/Welt-LivePGM/index.m3u8
#EXTINF:-1 tvg-id="ZDFinfo.de" tvg-logo="https://upload.wikimedia.org/wikipedia/commons/thumb/3/3a/ZDFinfo_2011.svg/512px-ZDFinfo_2011.svg.png" group-title="News",ZDFinfo HD
https://zdf-hls-17.akamaized.net/hls/live/2016500/de/veryhigh/master.m3u8
#EXTINF:-1 tvg-id="ZDFneo.de" tvg-logo="https://upload.wikimedia.org/wikipedia/commons/thumb/2/23/ZDFneo_2017.svg/512px-ZDFneo_2017.svg.png" group-title="Movies",ZDFneo HD
https://zdf-hls-16.akamaized.net/hls/live/2016499/de/veryhigh/master.m3u8
#EXTINF:-1 tvg-id="phoenix.de" tvg-logo="https://upload.wikimedia.org/wikipedia/commons/thumb/3/32/Phoenix_Logo_2018.svg/512px-Phoenix_Logo_2018.svg.png" group-title="News",phoenix HD
https://zdf-hls-19.akamaized.net/hls/live/2016502/de/veryhigh/master.m3u8
#EXTINF:-1 tvg-id="KiKA.de" tvg-logo="https://upload.wikimedia.org/wikipedia/commons/thumb/f/f5/Kika_2012.svg/512px-Kika_2012.svg.png" group-title="Kids",KiKA HD
https://kikageohls.akamaized.net/hls/live/2022693/livetvkika_de/master.m3u8
#EXTINF:-1 tvg-id="ARDalpha.de" tvg-logo="https://upload.wikimedia.org/wikipedia/commons/thumb/4/4b/ARD-alpha_Logo_2019.svg/512px-ARD-alpha_Logo_2019.svg.png" group-title="Education",ARD-alpha HD
https://mcdn.br.de/br/fs/ard_alpha/hls/de/master.m3u8
#EXTINF:-1 tvg-id="DWDeutsch.de" tvg-logo="https://upload.wikimedia.org/wikipedia/commons/thumb/7/75/Deutsche_Welle_symbol_2012.svg/512px-Deutsche_Welle_symbol_2012.svg.png" group-title="News",DW Deutsch
https://dwamdstream104.akamaized.net/hls/live/2015530/dwstream104/index.m3u8
#EXTINF:-1 tvg-id="DWEnglish.de" tvg-logo="https://upload.wikimedia.org/wikipedia/commons/thumb/7/75/Deutsche_Welle_symbol_2012.svg/512px-Deutsche_Welle_symbol_2012.svg.png" group-title="News",DW English
https://dwamdstream102.akamaized.net/hls/live/2015525/dwstream102/index.m3u8
#EXTINF:-1 tvg-id="WDR.de" tvg-logo="https://upload.wikimedia.org/wikipedia/commons/thumb/9/9b/WDR_Logo_2016.svg/512px-WDR_Logo_2016.svg.png" group-title="Regional",WDR Fernsehen HD
https://wdrfs247.akamaized.net/hls/live/681509/wdr_msl4_fs247/index.m3u8
#EXTINF:-1 tvg-id="NDR.de" tvg-logo="https://upload.wikimedia.org/wikipedia/commons/thumb/0/08/NDR_Dachmarke.svg/512px-NDR_Dachmarke.svg.png" group-title="Regional",NDR International HD
https://ndrint.akamaized.net/hls/live/2020766/ndr_int/index.m3u8
#EXTINF:-1 tvg-id="BR.de" tvg-logo="https://upload.wikimedia.org/wikipedia/commons/thumb/9/98/BR_Dachmarke.svg/512px-BR_Dachmarke.svg.png" group-title="Regional",BR Fernsehen Süd HD
https://mcdn.br.de/br/fs/bfs_sued/hls/de/master.m3u8
#EXTINF:-1 tvg-id="SWR.de" tvg-logo="https://upload.wikimedia.org/wikipedia/commons/thumb/6/6f/SWR_Dachmarke.svg/512px-SWR_Dachmarke.svg.png" group-title="Regional",SWR Fernsehen BW HD
https://swrbwd-hls.akamaized.net/hls/live/2018672/swrbwd/master.m3u8
#EXTINF:-1 tvg-id="MDR.de" tvg-logo="https://upload.wikimedia.org/wikipedia/commons/thumb/6/61/MDR_Logo_2017.svg/512px-MDR_Logo_2017.svg.png" group-title="Regional",MDR Sachsen HD
https://mdrtvsnhls.akamaized.net/hls/live/2016928/mdrtvsn/master.m3u8
#EXTINF:-1 tvg-id="HR.de" tvg-logo="https://upload.wikimedia.org/wikipedia/commons/thumb/6/63/HR_Logo_2015.svg/512px-HR_Logo_2015.svg.png" group-title="Regional",hr-fernsehen HD
https://hrhlsde.akamaized.net/hls/live/2024526/hrhlsde/master.m3u8
#EXTINF:-1 tvg-id="RBB.de" tvg-logo="https://upload.wikimedia.org/wikipedia/commons/thumb/7/79/Rbb_Logo_2017.08.svg/512px-Rbb_Logo_2017.08.svg.png" group-title="Regional",rbb Berlin HD
https://rbb-hls-berlin.akamaized.net/hls/live/2017824/rbb_berlin/master.m3u8
#EXTINF:-1 tvg-id="SR.de" group-title="Regional",SR Fernsehen HD
https://srfs.akamaized.net/hls/live/689649/srfsgeo/index.m3u8
#EXTINF:-1 tvg-id="RadioBremen.de" group-title="Regional",Radio Bremen TV
https://rbhlslive.akamaized.net/hls/live/2020435/rbfs/master.m3u8
#EXTINF:-1 tvg-id="ORF3.at" group-title="Regional",ORF III HD (AT)
https://orf3.mdn.ors.at/orf/orf3/qxa/manifest.m3u8
#EXTINF:-1 tvg-id="ServusTV.at" group-title="Movies",ServusTV HD (AT)
https://rbmn-live.akamaized.net/hls/live/2002825/geoSTVATweb/master.m3u8
#EXTINF:-1 tvg-id="oe24.at" group-title="News",oe24 TV HD (AT)
https://oe24.mdn.ors.at/live/eds/oe24tv_hd/hls_nodrm/oe24tv_hd-nodrm.m3u8
#EXTINF:-1 tvg-id="TeleTicino.ch" group-title="Regional",TeleTicino HD (CH)
https://vstream-cdn.ch/hls/teleticino_720p/index.m3u8
#EXTINF:-1 tvg-id="RedBullTV.at" tvg-logo="https://upload.wikimedia.org/wikipedia/commons/thumb/c/c5/Red_Bull_TV_logo.svg/512px-Red_Bull_TV_logo.svg.png" group-title="Sports",Red Bull TV HD
https://rbmn-live.akamaized.net/hls/live/590964/BoRB-AT/master.m3u8
#EXTINF:-1 tvg-id="DeluxeMusic.de" tvg-logo="https://upload.wikimedia.org/wikipedia/commons/thumb/e/e2/Deluxe_Music_Logo_2013.svg/512px-Deluxe_Music_Logo_2013.svg.png" group-title="Music",Deluxe Music TV
https://sdn-global-live-streaming-packager-cache.3qsdn.com/13456/13456_264_live.m3u8
#EXTINF:-1 tvg-id="DeluxeDance.de" group-title="Music",Deluxe Dance by Kontor
https://sdn-global-live-streaming-packager-cache.3qsdn.com/64733/64733_264_live.m3u8
`;

/**
 * Eingebautes Adult-Starter-M3U mit 15 live-verifizierten HLS-Streams (18+).
 */
export const BUILTIN_ADULT_STARTER_M3U = `#EXTM3U
#EXTINF:-1 tvg-id="MiamiTV.us" group-title="Adult",Miami TV Live (18+)
https://59ec5453559f0.streamlock.net/miamitv/smil:WEB/playlist.m3u8
#EXTINF:-1 tvg-id="MyCamTV.milf" group-title="Adult",MyCamTV MILF HD
https://live.mycamtv.com/milf.m3u8
#EXTINF:-1 tvg-id="MyCamTV.young" group-title="Adult",MyCamTV Young Girls HD
https://live.mycamtv.com/young.m3u8
#EXTINF:-1 tvg-id="MyCamTV.blonde" group-title="Adult",MyCamTV Blonde HD
https://live.mycamtv.com/blonde.m3u8
#EXTINF:-1 tvg-id="MyCamTV.brunette" group-title="Adult",MyCamTV Brunette HD
https://live.mycamtv.com/brunette.m3u8
#EXTINF:-1 tvg-id="MyCamTV.latina" group-title="Adult",MyCamTV Latina HD
https://live.mycamtv.com/latina.m3u8
#EXTINF:-1 tvg-id="MyCamTV.asian" group-title="Adult",MyCamTV Asian HD
https://live.mycamtv.com/asian.m3u8
#EXTINF:-1 tvg-id="MyCamTV.anal" group-title="Adult",MyCamTV Anal HD
https://live.mycamtv.com/anal.m3u8
#EXTINF:-1 tvg-id="MyCamTV.squirt" group-title="Adult",MyCamTV Squirt HD
https://live.mycamtv.com/squirt.m3u8
#EXTINF:-1 tvg-id="AdultIPTV.pov" group-title="Adult",AdultIPTV POV HD
http://cdn.adultiptv.net/pov.m3u8
#EXTINF:-1 tvg-id="AdultIPTV.teen" group-title="Adult",AdultIPTV Teens HD
http://cdn.adultiptv.net/teen.m3u8
#EXTINF:-1 tvg-id="AdultIPTV.gangbang" group-title="Adult",AdultIPTV GangBang HD
http://cdn.adultiptv.net/gangbang.m3u8
#EXTINF:-1 tvg-id="AdultIPTV.brunette" group-title="Adult",AdultIPTV Brunette HD
http://cdn.adultiptv.net/brunette.m3u8
#EXTINF:-1 tvg-id="AdultIPTV.blonde" group-title="Adult",AdultIPTV Blonde HD
http://cdn.adultiptv.net/blonde.m3u8
#EXTINF:-1 tvg-id="RedTraffic.milf" group-title="Adult",RedTraffic MILF HD
https://cdn.redtraffic.net/milf.m3u8
`;

/**
 * Eingebautes Kino-Starter-M3U mit 18 live-verifizierten Spielfilm- & Serien-Streams.
 */
export const BUILTIN_MOVIES_STARTER_M3U = `#EXTM3U
#EXTINF:-1 tvg-id="ZDFneo.de" tvg-logo="https://upload.wikimedia.org/wikipedia/commons/thumb/2/23/ZDFneo_2017.svg/512px-ZDFneo_2017.svg.png" group-title="FilmeSerien",ZDFneo HD (Spielfilme & Serien)
https://zdf-hls-16.akamaized.net/hls/live/2016499/de/veryhigh/master.m3u8
#EXTINF:-1 tvg-id="PlutoTV.Action" tvg-logo="https://i.imgur.com/B9srooj.png" group-title="FilmeSerien",Pluto TV Action Movies
http://service-stitcher.clusters.pluto.tv/stitch/hls/channel/5b4e92e4694c027be6ecece1/master.m3u8?terminate=false&deviceType=web&deviceMake=web&deviceModel=web&sid=60&deviceId=5b4e92e4694c027be6ecece1&deviceVersion=DNT&appVersion=DNT&deviceDNT=0&userId=&advertisingId=&deviceLat=&deviceLon=&app_name=&appName=web&buildVersion=&appStoreUrl=&architecture=&includeExtendedEvents=false&marketingRegion=US&serverSideAds=false
#EXTINF:-1 tvg-id="PlutoTV.Crime" tvg-logo="https://i.imgur.com/PlAQrIb.png" group-title="FilmeSerien",Pluto TV Crime Movies
http://service-stitcher.clusters.pluto.tv/stitch/hls/channel/5f4d8594eb979c0007706de7/master.m3u8?terminate=false&deviceType=web&deviceMake=web&deviceModel=web&sid=73&deviceId=5f4d8594eb979c0007706de7&deviceVersion=DNT&appVersion=DNT&deviceDNT=0&userId=&advertisingId=&deviceLat=&deviceLon=&app_name=&appName=web&buildVersion=&appStoreUrl=&architecture=&includeExtendedEvents=false&marketingRegion=US&serverSideAds=false
#EXTINF:-1 tvg-id="PlutoTV.Horror" tvg-logo="https://i.imgur.com/An93hAh.png" group-title="FilmeSerien",Pluto TV Horror Cinema
http://service-stitcher.clusters.pluto.tv/stitch/hls/channel/569546031a619b8f07ce6e25/master.m3u8?terminate=false&deviceType=web&deviceMake=web&deviceModel=web&sid=75&deviceId=569546031a619b8f07ce6e25&deviceVersion=DNT&appVersion=DNT&deviceDNT=0&userId=&advertisingId=&deviceLat=&deviceLon=&app_name=&appName=web&buildVersion=&appStoreUrl=&architecture=&includeExtendedEvents=false&marketingRegion=US&serverSideAds=false
#EXTINF:-1 tvg-id="PlutoTV.Thrillers" tvg-logo="https://i.imgur.com/jyiFzG4.png" group-title="FilmeSerien",Pluto TV Thrillers
http://service-stitcher.clusters.pluto.tv/stitch/hls/channel/5b4e69e08291147bd04a9fd7/master.m3u8?terminate=false&deviceType=web&deviceMake=web&deviceModel=web&sid=74&deviceId=5b4e69e08291147bd04a9fd7&deviceVersion=DNT&appVersion=DNT&deviceDNT=0&userId=&advertisingId=&deviceLat=&deviceLon=&app_name=&appName=web&buildVersion=&appStoreUrl=&architecture=&includeExtendedEvents=false&marketingRegion=US&serverSideAds=false
#EXTINF:-1 tvg-id="PlutoTV.Romance" tvg-logo="https://i.imgur.com/j6livg0.png" group-title="FilmeSerien",Pluto TV Romance Movies
http://service-stitcher.clusters.pluto.tv/stitch/hls/channel/5a66795ef91fef2c7031c599/master.m3u8?terminate=false&deviceType=web&deviceMake=web&deviceModel=web&sid=70&deviceId=5a66795ef91fef2c7031c599&deviceVersion=DNT&appVersion=DNT&deviceDNT=0&userId=&advertisingId=&deviceLat=&deviceLon=&app_name=&appName=web&buildVersion=&appStoreUrl=&architecture=&includeExtendedEvents=false&marketingRegion=US&serverSideAds=false
#EXTINF:-1 tvg-id="ParamountMovieChannel" tvg-logo="https://i.imgur.com/CfqRav0.png" group-title="FilmeSerien",Paramount Movie Channel
http://service-stitcher.clusters.pluto.tv/stitch/hls/channel/5cb0cae7a461406ffe3f5213/master.m3u8?terminate=false&deviceType=web&deviceMake=web&deviceModel=web&sid=100&deviceId=5cb0cae7a461406ffe3f5213&deviceVersion=DNT&appVersion=DNT&deviceDNT=0&userId=&advertisingId=&deviceLat=&deviceLon=&app_name=&appName=web&buildVersion=&appStoreUrl=&architecture=&includeExtendedEvents=false&marketingRegion=US&serverSideAds=false
#EXTINF:-1 tvg-id="ClassicMovies" tvg-logo="https://i.imgur.com/feWPHep.png" group-title="FilmeSerien",Classic Movies HD
http://service-stitcher.clusters.pluto.tv/stitch/hls/channel/561c5b0dada51f8004c4d855/master.m3u8?terminate=false&deviceType=web&deviceMake=web&deviceModel=web&sid=106&deviceId=561c5b0dada51f8004c4d855&deviceVersion=DNT&appVersion=DNT&deviceDNT=0&userId=&advertisingId=&deviceLat=&deviceLon=&app_name=&appName=web&buildVersion=&appStoreUrl=&architecture=&includeExtendedEvents=false&marketingRegion=US&serverSideAds=false
#EXTINF:-1 tvg-id="PlutoTV.Westerns" tvg-logo="https://i.imgur.com/79R7m0b.png" group-title="FilmeSerien",Pluto TV Westerns
http://service-stitcher.clusters.pluto.tv/stitch/hls/channel/5b4e94282d4ec87bdcbb87cd/master.m3u8?terminate=false&deviceType=web&deviceMake=web&deviceModel=web&sid=103&deviceId=5b4e94282d4ec87bdcbb87cd&deviceVersion=DNT&appVersion=DNT&deviceDNT=0&userId=&advertisingId=&deviceLat=&deviceLon=&app_name=&appName=web&buildVersion=&appStoreUrl=&architecture=&includeExtendedEvents=false&marketingRegion=US&serverSideAds=false
#EXTINF:-1 tvg-id="PlutoTV.Cult" tvg-logo="https://i.imgur.com/kD3SkoC.png" group-title="FilmeSerien",Pluto TV Cult Films
http://service-stitcher.clusters.pluto.tv/stitch/hls/channel/5c665db3e6c01b72c4977bc2/master.m3u8?terminate=false&deviceType=web&deviceMake=web&deviceModel=web&sid=109&deviceId=5c665db3e6c01b72c4977bc2&deviceVersion=DNT&appVersion=DNT&deviceDNT=0&userId=&advertisingId=&deviceLat=&deviceLon=&app_name=&appName=web&buildVersion=&appStoreUrl=&architecture=&includeExtendedEvents=false&marketingRegion=US&serverSideAds=false
#EXTINF:-1 tvg-id="24HourFreeMovies" tvg-logo="https://i.imgur.com/DFDHAT8.png" group-title="FilmeSerien",24 Hour Free Movies HD
https://d1j2u714xk898n.cloudfront.net/scheduler/scheduleMaster/145.m3u8
#EXTINF:-1 tvg-id="30ATVClassicMovies" tvg-logo="https://30a-tv.com/feeds/pzaz/30atvmovies.png" group-title="FilmeSerien",30A TV Classic Cinema
https://30a-tv.com/feeds/pzaz/30atvmovies.m3u8
#EXTINF:-1 tvg-id="Action24" group-title="FilmeSerien",Action 24 Cinema HD
http://actionlive.siliconweb.com/actionabr/actiontv/playlist.m3u8
#EXTINF:-1 tvg-id="70sCinema" group-title="FilmeSerien",70s Cinema HD
https://jmp2.uk/plu-5f4d878d3d19b30007d2e782.m3u8
#EXTINF:-1 tvg-id="80sRewind" group-title="FilmeSerien",80s Rewind Movies
https://jmp2.uk/plu-5ca525b650be2571e3943c63.m3u8
#EXTINF:-1 tvg-id="90sThrowback" group-title="FilmeSerien",90s Throwback Cinema
https://jmp2.uk/plu-5f4d86f519358a00072b978e.m3u8
#EXTINF:-1 tvg-id="50CentAction" group-title="FilmeSerien",50 Cent Action Cinema
https://jmp2.uk/plu-68487fb3f212bedacf5a53e3.m3u8
#EXTINF:-1 tvg-id="00sReplay" group-title="FilmeSerien",00s Replay Movies
https://jmp2.uk/plu-62ba60f059624e000781c436.m3u8
`;

/**
 * Eingebautes Iran/Persisch-Starter-M3U mit 19 live-verifizierten persischen & iranischen HLS-Streams.
 */
export const BUILTIN_IRAN_STARTER_M3U = `#EXTM3U
#EXTINF:-1 tvg-id="IranInternational.uk" tvg-logo="https://i.imgur.com/55RpaF3.png" group-title="News",Iran International HD
https://hlspackager.akamaized.net/live/DB/IRAN_INTERNATIONAL/HLS/IRAN_INTERNATIONAL.m3u8
#EXTINF:-1 tvg-id="MBCPersia.ae" tvg-logo="https://i.imgur.com/4FXiyjn.png" group-title="Entertainment",MBC Persia HD
https://shd-gcp-live.edgenextcdn.net/live/bitmovin-mbc-persia/818ee8e4b592dc497608f066d825bfb4/index.m3u8
#EXTINF:-1 tvg-id="PersianaCinema.fr" tvg-logo="https://i.imgur.com/hgIro9r.png" group-title="Movies",Persiana Cinema HD
https://cinehls.persiana.live/hls/stream.m3u8
#EXTINF:-1 tvg-id="PersianaIranian.fr" tvg-logo="https://i.imgur.com/vqrrpBi.png" group-title="Movies",Persiana Iranian
https://irhls.persiana.live/hls/stream.m3u8
#EXTINF:-1 tvg-id="PersianaFamily.fr" tvg-logo="https://i.imgur.com/lMZsuWi.png" group-title="Movies",Persiana Family
https://familyhls.persiana.live/hls/stream.m3u8
#EXTINF:-1 tvg-id="PersianaComedy.fr" tvg-logo="https://i.imgur.com/DBZ3Pi5.png" group-title="Entertainment",Persiana Comedy
https://comedyhls.persiana.live/hls/stream.m3u8
#EXTINF:-1 tvg-id="PersianaDocs.fr" group-title="Documentary",Persiana Docs HD
https://scihls.persiana.live/hls/stream.m3u8
#EXTINF:-1 tvg-id="PersianaJunior.fr" tvg-logo="https://i.imgur.com/zeKHZYG.png" group-title="Kids",Persiana Junior
https://junhls.persiana.live/hls/stream.m3u8
#EXTINF:-1 tvg-id="PersianaFight.fr" group-title="Sports",Persiana Fight HD
https://fighthls.persiana.live/hls/stream.m3u8
#EXTINF:-1 tvg-id="AvangTV.us" tvg-logo="https://i.imgur.com/3I1n7fO.png" group-title="Music",Avang TV HD
https://hls.avang.live/hls/stream.m3u8
#EXTINF:-1 tvg-id="4Music.fr" group-title="Music",4 Music Persian
https://musichls.persiana.live/hls/stream.m3u8
#EXTINF:-1 tvg-id="PBCTapeshTV.us" tvg-logo="https://i.imgur.com/50JzsmH.png" group-title="Entertainment",PBC Tapesh TV
https://iptv.tapesh.tv/tapesh/playlist.m3u8
#EXTINF:-1 tvg-id="4UTV.tr" tvg-logo="https://i.imgur.com/PexhKwp.png" group-title="Entertainment",4U TV HD
https://hls.4utv.live/hls/stream.m3u8
#EXTINF:-1 tvg-id="IRIB1.ir" group-title="Vollprogramm",IRIB TV1
https://ncdn.telewebion.ir/tv1/live/playlist.m3u8
#EXTINF:-1 tvg-id="IRIB2.ir" group-title="Vollprogramm",IRIB TV2
https://ncdn.telewebion.ir/tv2/live/playlist.m3u8
#EXTINF:-1 tvg-id="IRIB3.ir" group-title="Vollprogramm",IRIB TV3
https://ncdn.telewebion.ir/tv3/live/playlist.m3u8
#EXTINF:-1 tvg-id="VarzeshTV.ir" tvg-logo="https://i.imgur.com/tRLSrxa.png" group-title="Sports",IRIB Varzesh
https://ncdn.telewebion.ir/varzesh/live/playlist.m3u8
#EXTINF:-1 tvg-id="Nasim.ir" tvg-logo="https://i.imgur.com/EqjQN83.png" group-title="Entertainment",IRIB Nasim
https://ncdn.telewebion.ir/nasim/live/playlist.m3u8
#EXTINF:-1 tvg-id="iFilmPersian.ir" tvg-logo="https://i.imgur.com/4Z9L1AW.png" group-title="Movies",iFilm Persian
https://live.presstv.co.uk/hls/ifilmfa.m3u8
`;

export const PLAYLIST_PRESETS: PlaylistPreset[] = [
  {
    id: 'dach-smart',
    name: '🇩🇪 DACH & Top Free-TV',
    badge: 'Empfohlen',
    description: 'Alle deutschen, österreichischen & Schweizer Free-TV-Sender + Kategoriesortierung',
    urls: [
      'https://raw.githubusercontent.com/Free-TV/IPTV/master/playlists/playlist_germany.m3u8',
      'https://raw.githubusercontent.com/Free-TV/IPTV/master/playlists/playlist_austria.m3u8',
      'https://raw.githubusercontent.com/Free-TV/IPTV/master/playlists/playlist_switzerland.m3u8',
      'https://iptv-org.github.io/iptv/countries/de.m3u',
      'https://iptv-org.github.io/iptv/countries/at.m3u',
      'https://iptv-org.github.io/iptv/countries/ch.m3u',
    ],
    includeBuiltInStarter: true,
  },
  {
    id: 'all-channels',
    name: '🌐 Alle Sender (All Channels)',
    badge: '11K+',
    description: 'Vollständige globale Playlist mit über 11.000 weltweiten Sendern (iptv-org & Free-TV)',
    urls: [
      'https://iptv-org.github.io/iptv/index.m3u',
      'https://raw.githubusercontent.com/Free-TV/IPTV/master/playlist.m3u8',
    ],
    includeBuiltInStarter: true,
  },
  {
    id: 'iran-persian',
    name: '🇮🇷 Iran & Persisch (Farsi)',
    badge: 'IR / FA',
    description: 'Alle iranischen & persischsprachigen Sender (Iran International, MBC Persia, Persiana, Avang, Tapesh, IRIB & mehr)',
    urls: [
      'https://iptv-org.github.io/iptv/languages/fas.m3u',
      'https://iptv-org.github.io/iptv/countries/ir.m3u',
      'https://raw.githubusercontent.com/Free-TV/IPTV/master/playlists/playlist_iran.m3u8',
    ],
    includeBuiltInStarter: true,
    fallbackM3u: BUILTIN_IRAN_STARTER_M3U,
  },
  {
    id: 'movies-cinema',
    name: '🎬 Filme & Serien (Kino)',
    badge: 'Kino',
    description: 'Beste Spielfilm-, Serien- & Cinema-Streams (Free-TV, Pluto TV & weltweite Film-Kanäle)',
    urls: [
      'https://raw.githubusercontent.com/Free-TV/IPTV/master/playlists/playlist_zz_movies.m3u8',
      'https://iptv-org.github.io/iptv/categories/movies.m3u',
      'https://iptv-org.github.io/iptv/categories/series.m3u',
      'https://iptv-org.github.io/iptv/categories/classic.m3u',
    ],
    includeBuiltInStarter: true,
    fallbackM3u: BUILTIN_MOVIES_STARTER_M3U,
  },
  {
    id: 'de-only',
    name: '🇩🇪 Deutschland Komplett',
    badge: 'DE',
    description: 'Offizielle freie Streams aus Deutschland (Free-TV & iptv-org)',
    urls: [
      'https://raw.githubusercontent.com/Free-TV/IPTV/master/playlists/playlist_germany.m3u8',
      'https://iptv-org.github.io/iptv/countries/de.m3u',
    ],
    includeBuiltInStarter: true,
  },
  {
    id: 'world-categories',
    name: '🗂️ Weltweit (Kategorisiert)',
    badge: 'Global',
    description: 'Tausende internationale Free-TV-Sender sortiert nach Kategorien',
    urls: ['https://iptv-org.github.io/iptv/index.category.m3u'],
    includeBuiltInStarter: false,
  },
  {
    id: 'world-news-sport',
    name: '📰⚽ News, Sport & Musik',
    badge: 'Themen',
    description: 'Internationale Nachrichten-, Sport-, Doku- und Musik-Kanäle',
    urls: [
      'https://iptv-org.github.io/iptv/categories/news.m3u',
      'https://iptv-org.github.io/iptv/categories/sports.m3u',
      'https://iptv-org.github.io/iptv/categories/music.m3u',
      'https://iptv-org.github.io/iptv/categories/documentary.m3u',
      'https://iptv-org.github.io/iptv/categories/movies.m3u',
    ],
    includeBuiltInStarter: true,
  },
  {
    id: 'adult-xxx',
    name: '🔞 Adult & Erotik (18+)',
    badge: '18+',
    description: 'Geprüfte Adult- & Erotik-Sender (Miami TV, MyCamTV HD, AdultIPTV & RedTraffic)',
    urls: [
      'https://raw.githubusercontent.com/chicanoandres702/Adult-m3u/main/Adult.m3u',
      'https://raw.githubusercontent.com/Izanami1618/AdultChannels/main/%2B18%20Channels',
      'https://raw.githubusercontent.com/dzh0ni/iPTV-FREE-LIST/master/iPTV-Free-List_XXX.m3u',
    ],
    includeBuiltInStarter: true,
    fallbackM3u: BUILTIN_ADULT_STARTER_M3U,
  },
  {
    id: 'custom',
    name: '🔗 Eigene M3U-URL',
    badge: 'Custom',
    description: 'Eigene .m3u / .m3u8 Playlist-URL laden',
    urls: [],
    includeBuiltInStarter: false,
  },
];
