import fs from 'node:fs';
import path from 'node:path';

// Search Console 20-11-2026 a 17-12-2026: 1150 fichas prioritarias: trece bloques de 50 y un bloque masivo de 500 de 50 (por impresiones, posición 5-20).
// Pendiente de verificar posible duplicidad: Talleres Rufino (113c2ff7) y Bosch Car Service Talleres Rufino (bb6ebc39); misma ubicación y teléfonos distintos. No se optimiza la primera hasta aclararlo.
// Pendientes de cotejar: Brian/Bryan Neumáticos Yeray (a5d6c155/24ed118c), teléfono compartido en dos localidades; Xeraco Motor (31984ff1/f017ae01), nombre y número de vía similares.
// Décimo bloque: se omiten Brian Neumáticos Yeray San Isidro (5158d620), posible ficha relacionada, y Autocober (0689e452), pendiente de verificar clasificación.
// Undécimo bloque: Taller de Mecánica Luciano (fe004843) excluido hasta confirmar dirección.
// Bloque masivo 651–1150: exclusiones para revisión manual: 6dec7492, cf401491, 5be2f10e, e4b4d468, 73c5a26d, 4fa2d52d.
// Verificación HTTP 20-12-2026: 93 URLs pendientes de repetir tras respuestas 429: 210bd0c7, 1e71b103, 58eaff40, ff739b9d, 4da445d8, ff8adae6, 7c6472aa, 06f7582f, cc3471f0, 7a49183f, 68f98234, 8a6437e0, 4bd1ba27, f0046518, 8f9a90c1, 2acbabb9, 0ef96e9d, 6733fd9f, 09be5e9b, a3416910, 6625663c, 944cb29a, ab945d9e, 4c27d7cb, de85387d, ee03b126, 27d6d2cb, c8bb7a61, cb37b398, 91fe7397, 1bcbbf6d, 68f70223, 7e1d4b60, d422243d, 406f7148, 99eb06ad, 9c67d370, d5b75bf1, 549936fa, e2b2ad6b, 09470a8d, 04b42817, d0bf135f, ead5c648, 56107a5c, 7e79c88f, 914b54d3, 884e7f11, 31d49bc5, f3b9c6bd, 6122dec9, a755c215, 2c379d1a, 4fd495ea, 45364772, 5ae611c5, 5427a153, e592d89f, 0009ba89, 5ef0a658, 22efdf27, 989f41ed, e2ab3efb, a47da29d, 5fc845bb, 57486362, db5a1940, 20cb7a93, 96485e86, 21a329e1, 98e1a6f9, b0a546a2, fce178a2, 7b09eaf5, a2191d76, a7216074, e1ee0f9e, 57941c5b, 6fb981b7, 79186069, 88bc9673, 116c23f2, 14af3ca2, b608aeee, ff38ad68, 1f746ce0, a0823c92, 40c8c03a, d9003575, 0164658c, 914d63bb, aa288727, f2a3f2d3.
// El contenido se vuelve a construir desde datos publicados al sincronizar el Editor V4.
const priorityIds = new Set(["44eb4e71","c08832f3","5767101b","9ca5d6a4","92e6bc4b","bd94df41","d5fceaa4","462d2fd6","d8071f95","fc60a53a","471253b5","ca3f6978","a4e7b114","29babd43","7d24bd72","0c445e17","ade02c3e","a8684cf5","567846ce","dc5ee1d6","f1899875","22aae3ab","00743d3f","c4045df9","899e96d6","eff0502d","d3a30cc4","766549f2","a3a41465","45cfbdc7","336a5f14","013b2a1d","a06d2fad","a0f5251b","985f96e1","b63cc037","1e055222","79047cef","f75840c2","4733cb13","7d6cbfcb","1c21f8ef","293c3967","7c57227c","12a5f302","bd53bcae","75fe9be5","20de1916","110775e8","4deceef7","b5c06a1b","3956f34a","7eb3e439","5f424a3f","cf79adfa","4a64008c","756b3b92","d4176a94","270f11ba","f4398508","d67294df","caceff15","af57b299","3f2d8862","bc344874","dcc8dde7","121c4cc2","76aba58f","b2a3f23b","5fcfe2ca","a55e9f51","91d1c030","87b10874","77c30f5a","85e212ac","e3d4f386","d19409c1","ca9e9b09","d9b95809","f633bf1f","febc2651","d9c33b42","87c8930a","b703ccd4","cfd7579b","3d9720a0","bfa9f32c","cebafea3","f18deb04","949fb128","3e3c4d0c","2de6dbbb","a1ef5126","d62d5271","86d2b9c9","b232fd9a","6965ffd9","7ad4ce45","be6dfbee","0418aa57","e8b5ffb1","b5cb4f5a","1f5d83a3","490308a3","56f00a03","29ced825","4b74ff42","37f952c8","d690b5b4","8bbf171e","e9044a3f","08cdfd8c","fedd31a6","bb3812aa","74f98a46","9f5251ec","4ff4145f","ab1b0177","e7527bf6","e1d4e75b","436657bf","75c1cf5d","2c4753b5","52131afb","22b170e2","de7ab6fd","cfce3580","87bacdf3","01adbc6b","095269f0","f756040c","52564d8d","69b56f6b","122174b3","1240d406","698bc651","f3ad841d","3bd1c490","6f0d5b2d","e3bd40e7","d6d7aafc","ca124f7e","b778166e","50f1d793","12bbfb14","163a1b5b","db00110b","7efdfa66","92e98053","29101d4e","f404be00","df42d003","04b9fb7e","5274f427","54d9ff6c","5bf2bf6d","21d9241a","a07f8a63","4bc63f5d","997b9154","4c7cf2a6","fff181d6","d0abd278","99400add","7e137ac2","50296fa4","cecc7b77","d5f9e518","4d5c8855","9777aa5e","6dbd9eb4","c8f73fe6","bbcac462","04f98ef3","bf5d7731","588d11ac","a82d96a7","eadd7b34","a1bad435","b3741454","c47a398a","1938ca93","fe49491a","a80194e4","f877d0d5","c972e1c8","13394ed9","6c10e27a","a800a317","144804a2","6353d2eb","c30aee7d","689ed41a","6b886c0a","03e3bb1a","4735224f","4f163db4","8f15eab3","37b7c7ee","a3b1dbb5","0a1a9dbd","8b1b918e","79e93537","2438a43a","781bbcea","cc829882","9e0d057a","24ab49da","3efe6f32","929f5740","543f1683","f23bab32","ae23c84e","914ddffc","4ca69cf6","7158fb4d","0ca4bda7","d3f4b833","2e2ac536","4796556c","c4c31a06","e62d8f4c","619e1208","1282b975","1e077f50","36852fd0","1e98d236","28c64dff","130584ab","1ce4032d","5bf45acc","0612f4ea","f2c43554","792e14b0","4cea9473","8a6029c1","274a0679","da918a46","45b9284f","8a683864","8464c16c","ae0cb01b","565e1bf9","832c73fe","6263bfb9","92724b55","104aadfb","218bac8f","3232ac29","41e56085","d6ac534a","3aa73ea9","3d067aed","8bdd0b57","321413ec","cd748124","a4b1a6d4","e03198c0","7dea40e1","f1201ac9","18a589a4","f45915e1","2d7ff377","7240349a","d700cc44","135aad77","16b4f2b7","e2a27482","90e6420b","e2f7913a","38d560dc","c09e0988","f3e5905a","f5946080","b38231b9","95e523a8","4fccc75e","9a3de5b0","f6aa99f7","77fb0ffc","7c65803e","0b542143","00f83fcf","5d20ba12","1f856e8b","2d8c4ff4","563acf85","862cfca6","af0c3282","1dc880eb","78d8224c","e4782e20","9300a75a","16a223d3","fd329e4c","e687967b","caee41c3","91a31a16","c0730452","cf1d97df","f6a1a557","07036740","ec443e97","4dba30d0","ee416ddb","1cab2b4a","c4959c55","d71fba47","1e71b103","a741ef65","56438fde","5e2763e2","3777221a","787a136c","0726dfe5","aa9291f7","3e8f2c73","26c4ad0a","5783830d","0b4aeb6b","1a7910ee","d9a3f296","7ec9bc57","c1e90e69","d1b9cb6a","36561fba","42af110b","84fd3261","c7dd1f95","e1ecf0d7","c4b0be70","7a8e1012","80c85ee2","9545f9ea","a76e3343","210bd0c7","58eaff40","635ecca1","007df573","2d8cbec5","ff739b9d","92f8faf7","c4a70e28","ff8adae6","38de401f","06f7582f","ab89d518","e981f366","4da445d8","7c6472aa","cc3471f0","54624904","48b59c63","a9636083","68f98234","8a6437e0","4bd1ba27","7a49183f","edca343b","cd57438c","f0046518","1f3a3ac4","09be5e9b","6dc7ad2c","e9ebf532","cb37b398","2acbabb9","2ddb4680","50828d30","8f9a90c1","0ef96e9d","6733fd9f","cf781edf","e4fdcb4b","f45a3a98","91fe7397","ee03b126","1049aa43","27d6d2cb","a3416910","6625663c","ab945d9e","68f70223","d422243d","944cb29a","7e1d4b60","c8bb7a61","ff357cbf","4c27d7cb","de85387d","406f7148","60a5946a","c19b02f3","1bcbbf6d","8b261828","9c67d370","99eb06ad","c23f3f16","a39dbc78","f0ee3b66","a4a50fb6","549936fa","d5b75bf1","6bb3470c","e2b2ad6b","09470a8d","dd66643d","914b54d3","2d119d2c","599aca08","f19122c4","3e7f896f","884e7f11","2c379d1a","ead5c648","777dc048","49a2ec20","23718d13","45364772","4fd495ea","d0bf135f","1e1bd08d","7ea257ad","e592d89f","5ae611c5","9f994bb9","a47da29d","6122dec9","50e616c0","f3b9c6bd","989f41ed","04b42817","56107a5c","5ef0a658","b43a3c9c","7e79c88f","e4151f02","08376a83","a755c215","0009ba89","2ead1b7f","31d49bc5","e2ab3efb","3bc2507d","72b687f8","717224f4","8ee28835","5427a153","22efdf27","d9cec8c0","5fc845bb","96485e86","57486362","20cb7a93","db5a1940","d51c6c49","d88b842b","545eca2b","8d14ede5","af176c99","d94552ae","6fb981b7","b0a546a2","79186069","65a2f1e7","0239b34a","1f746ce0","a7216074","fce178a2","21a329e1","a2191d76","d9e66b7b","98e1a6f9","bd52536e","e1ee0f9e","ff38ad68","7b09eaf5","914d63bb","d8bdee3b","b699edc3","88bc9673","9c1cd061","74270963","7ca9d343","8a7d57c8","57941c5b","0283e5f9","0164658c","1dd09c8a","aa288727","7823b284","b608aeee","14af3ca2","116c23f2","0f37d1b1","a0823c92","d9003575","dcf91d45","40c8c03a","f2a3f2d3","40d30007","ad9ccc7e","11dd833c","2059379a","eadc8284","26ca7af9","a5bf2a58","572e4a68","9d5d85e9","7b92e1f5","82e5f1c8","9d07a9c4","05ff2468","b58bdea5","63c7fdd5","ebd28c9a","47a12314","96b1dbf3","02e80bb8","38eaa4be","dabfd662","b0edaded","ec62cf87","eae455ab","b80ddcd8","0d169d3b","f79a1290","e32dcb79","7118aae0","3561d36d","c4891115","749c7246","4f3af70b","0abefcf9","ac9e9a12","27cd59b9","cea94ad5","6ee15e47","f3ff959c","fe13ac06","d4e38692","14cd5f0a","62bcdc3d","6e043187","335e0179","8ab2b0c6","20abd0cb","d355ae08","b51d96e9","36d1c6be","5cd2a65b","e9bb54cb","5949ad36","c0f29f87","38da98fc","34c90aa4","42844459","8b3bdf87","0f9422ce","2f1edcfd","e549e01c","e08bdeb4","7b05e967","434877a9","61dc957e","11e7ab5a","ea32f7ea","27224132","7ffc606b","ff89efe6","5f596dc8","5dba6bd3","89299875","737d7de3","3f69f7c8","f8809711","dd316675","7a6271a6","6727c853","c7aa0805","e7ce2e8e","a8b41954","23e29dc2","8369a2f0","f81435c1","0837f970","5ca1640c","3b2e3d4f","80b0395a","23cd6386","da46387a","f17403e0","f3471e22","efdad603","d11d9885","a3c09465","99b9acc7","86255a6f","cecd5f6c","9f5efdad","ff71a566","b5cd83b9","a3bb10ad","3eb11b96","011aff54","e1ee16e6","825fd7a6","beee33ce","6e6034ec","242849d5","583a822d","ed56fa02","78b185d9","ccbfebe2","3a81be35","6393f785","19306f3e","4698d1ef","0f29d09e","ca3c6fab","68f81736","7ad7419d","001eb505","95674c6a","961454d0","90f3a549","24ca3aa4","5a4dbd6c","cbb5ca15","27e4580c","fa09fe6a","69e09a93","b6f5c9a5","b36a9763","950a1d4f","aa0baae3","a44e5da9","c0f95b26","93a252bd","0b6e0d24","7dccea18","21f92210","67e47b7b","2ed78a5d","ec449fb1","4eac9506","63b0e8bc","6999aeb4","9ca4ffa5","bec436ab","9a3b21d9","ee0d783c","d1cd91f6","ca61ca2d","e2e404ca","325e6c03","0b7121c6","ed507b11","f6bf28f9","93accd36","37e73fbd","4fb0e923","e5cc5e9c","d219e510","7f436f08","6767779d","60301a50","39a108f5","428637a4","4aa3bcd7","85e11abb","fde97c66","45727424","961255dc","baeb7762","662ffd3c","242fcbaa","e1c3cc0d","245a3aca","bcb905d5","ca114226","b8879205","9ed715c5","9ba2afff","22271506","5ec2ad40","de5d259f","c437c4ec","bbe7f03b","55855b6b","aad2ac83","724c98f2","6fcc3656","2a5625ed","25265dfd","0f23c9da","e466df27","205145e2","8f422196","93110922","89a0785e","8af1ca0e","8646ff72","8efce4f1","5da9b345","68b1a755","f9c29d18","95a14689","aa8e5ecd","d380f834","934d1f75","01077b3f","55236acf","7ac9a6aa","fc0fc0cf","b6d9c4ad","25137b61","2cdf994a","702c0426","8205e7f5","e67c5091","217a176e","a81e7206","ef422d8a","8aebb1be","d7951eb8","32992b45","19d5111c","3296e846","d798d223","c5c6aa3a","960e52f5","a829ae34","e63f24c3","7c86e6c1","1fc92773","8f0333f1","6df420bf","6042ebef","b9b4f00d","4c586a5e","71d7600b","d4560401","526a0a4b","15146fa8","428562ed","ed70f023","bba79160","37ff223c","202001fe","84679606","2d1946cf","e34dfce6","907c85e1","88854e3d","d039b88b","ab3bad21","4638fc33","5a163e9b","d8a1534d","fdd17b51","8fe28d11","2d7d0138","e797e4ee","c05d0c9b","bcba5d33","285aea51","24ed118c","015995b9","920f8480","e8cdc37e","304a152d","2164148b","1fc5acce","e6447465","dff12745","cd5defa9","e3032f21","1135d9fc","1a64dd73","8a26b913","9c5ee521","fe87facb","54fe56e4","3aca040a","a3238e88","89199046","728e8d5a","a45d403f","62fed93e","97341e5e","465f2cf9","0e0a997f","5c117312","d2a96bf5","f017ae01","0f15fa6e","9f8e1e48","7ac1054e","92b7029f","02ff52dc","14db1474","1e632dcb","fc1184dd","01b0db08","80eca9b5","7b48ecc8","bc10d95b","07dae5ac","fca7ba7a","cc6ce6a7","1019c3ba","cca38b5d","cbf3d8f5","884e383e","abff8a31","fef37696","a809a234","9e107d32","b19592a1","f981d0d8","e60b5985","4ff876e0","e1118501","7b93fdf3","160448b2","82a08732","5e29e87b","d60e12de","8adb159b","b43ef192","e675f448","d1fb37a2","2e5c6539","8b82e7ad","a612318b","c3c4d755","74bd818a","b2dfb173","c0884625","d6126b3e","d4770166","90c694ca","066ccd6a","f2d429dd","7d2d16b8","134e78f4","3eac3439","532e61a8","12b43d83","2d07149f","36d77153","a8c1bc08","e418d3bf","e7c9c52d","1c7676d2","20f1ba71","318de8be","0b9bd53d","9c4078d6","f03c4d8f","0b07741b","1aa76b78","78c814f7","a01dab75","628bc06c","f3b3bfb8","470c94df","487e7640","5de13a6c","7313dc2b","77cde59d","89f3e6c1","858bc289","c3eed451","2e61a0dd","717b418a","a725c05c","6251d1eb","4a8b994b","ce6679ec","f908a351","fa676126","30f8b9bc","8aed7cd7","1e92c9b5","48dc88b8","5b7ec0f1","d685db02","6a27f2f3","bb6ebc39","1f97be13","6be36f85","db356390","f73a7afe","821169b0","bd40c0d6","24148aaa","3166236f","a897b560","afd3606a","ed382263","74f99433","d005d6b4","1bf58ec9","58c97f3e","928a2ee1","cdebea26","121d8c72","5c24256e","d28e4eac","17a7623b","4a137abd","4e5f32a8","c5aabc8f","87c60734","8d84988d","378cd4cd","390ba849","b5482ca2","2352bcc3","d412aa86","f40776ff","1dbfb70d","7917fe21","86992d7e","cde8d62c","518234b2","5a46d3ec","65a09b03","101de919","2a008c71","5bb26ad2","811ae49c","b68c905b","d522f749","0e84c352","45b14252","8048e4c3","e331d159","07916ba7","3c87fd70","5f87e146","874d229c","91e6e6ea","0c3c4740","448e6e60","105e7b12","21fd1a15","a98e9cc2","f157b86d","0bbd53b4","4551e99d","5698e38d","6ca4876b","8afa8613","3eaa8af0","9e9766a9","e2ff2e5d","2289bc2a","844a8ace","ec4985b6","398b76fd","6179889e","6de40968","8941a013","dbde3ba7","363b67c8","821a1110","9a4f199a","b2036e77","f9d646ec","52b5ca63","bcf43737","4d7298d6","d6f8030a","0a49de64","b5d9294b","10d9f406","4c46839e","6974d170","83b57c2a","868f9e53","a454d1f7","b0f64e28","b179a251","cd17500a","1fd0fa66","461a9fb1","5b8f62f4","646c3f74","68240ccc","c2b6a2eb","1a5f0504","1e69c894","2b73a07a","2f8650d5","bc2e41f6","c8f6c2c8","e5e03436","6940cdc6","7afada35","9d087165","c5d0aeac","31f2034c","56b89e2f","8baa6814","bd96d77c","ea672eb6","2e048a0f","6d1f3887","bc0b1fa0","dc11d368","662fd47d","a0eb0dbf","c4f8f0bd","d0aebf79","e3533c4e","eb8c4151","ecaa570c","3263db6e","7163bdf2","b9d69dd5","05b8f299","1ac25544","5201da41","92a8a79f","e7b9a07a","f51514b6","277cc51b","3461fc3b","8870a48e","8c3a8471","afcb6728","b7dc9da2","0e034f7f","59fe40f5","851629c7","2ef7037d","cdbafc9d","f0bd7737","20cbf91e","4652e1c8","6aacd6c6","96bf0157","a96f6ea5","aa89aca5","e2392a0e","f9b4f26e","03c3316c","5e2d16fa","8989fa98","c54fce9e","08a50ac2","2001b4ff","2e85b91e","63b8cc84","b7fb35ac","1afa368a","764ee365","e7a0f9f7","023c7b55","10f91d43","11ac5d14","13a12898","1e0746db","3b221895","6efded1f","894713c2","b85dd9c8","c94d2078","8f9c5277","d0428d35","f2c016d8","f3573601","43e497dd","bfabfb59","c713be68","cee7c676","0a3e46d8","2034bb05","25f82a4e","7909fd89","7f764cdd","b2712740","bb542fa3","49175410","58127548","a4434508","d42e9dec","e77338ea","6d750a3a","be58d70e","066c72b5","0a381912","148021b1","3eab34a6","539ef058","6c56511f","9c1ddb1a","e9171624","139f4760","230914ae","492baa6a","5c4b46ac","613fd634","02d26112","17a38a1a","3e3bdd01","66b920a2","acf2f366","c45df731","fd6943f2","2aea43bf","719c2ff2","7675fcde","84501a1d","8d22ef07","b5140cc6","d3cb781c","f77de684","023da9e5","144d4fe7","1a270dbb","7f304273","90e08c1f","b85b7f37","ba5f2f49","e89c191e","08ee2674","0d6fc3ce","4417667e","cd13d12c","f517ad9d","021a682f","3dc092d3","5320c31e","d5fc8241","faa6f4ea","10640aab","24a2f648","7095732c","a8cb6258","cf51a63d","e2478cf0","fc9a3a15","ff2cafed","0019f4da","0256d0f4","7163e39b"]);

function optimizeWorkshop(html,id,production=false){
  const tenthBlock=new Set(["9a3b21d9","ee0d783c","d1cd91f6","ca61ca2d","e2e404ca","325e6c03","0b7121c6","ed507b11","f6bf28f9","93accd36","37e73fbd","4fb0e923","e5cc5e9c","d219e510","7f436f08","6767779d","60301a50","39a108f5","428637a4","4aa3bcd7","85e11abb","fde97c66","45727424","961255dc","baeb7762","662ffd3c","242fcbaa","e1c3cc0d","245a3aca","bcb905d5","ca114226","b8879205","9ed715c5","9ba2afff","22271506","5ec2ad40","de5d259f","c437c4ec","bbe7f03b","55855b6b","aad2ac83","724c98f2","6fcc3656","2a5625ed","25265dfd","0f23c9da","e466df27","205145e2","8f422196","93110922"]).has(id);
  const eleventhBlock=new Set(["ff71a566","b5cd83b9","a3bb10ad","3eb11b96","011aff54","e1ee16e6","825fd7a6","beee33ce","6e6034ec","242849d5","583a822d","ed56fa02","78b185d9","ccbfebe2","3a81be35","6393f785","19306f3e","4698d1ef","0f29d09e","ca3c6fab","68f81736","7ad7419d","001eb505","95674c6a","961454d0","90f3a549","24ca3aa4","5a4dbd6c","cbb5ca15","27e4580c","fa09fe6a","69e09a93","b6f5c9a5","b36a9763","950a1d4f","aa0baae3","a44e5da9","c0f95b26","93a252bd","0b6e0d24","7dccea18","21f92210","67e47b7b","2ed78a5d","ec449fb1","4eac9506","63b0e8bc","6999aeb4","9ca4ffa5","bec436ab"]).has(id);
  const twelfthBlock=new Set(["5cd2a65b","e9bb54cb","5949ad36","c0f29f87","38da98fc","34c90aa4","42844459","8b3bdf87","0f9422ce","2f1edcfd","e549e01c","e08bdeb4","7b05e967","434877a9","61dc957e","11e7ab5a","ea32f7ea","27224132","7ffc606b","ff89efe6","5f596dc8","5dba6bd3","89299875","737d7de3","3f69f7c8","f8809711","dd316675","7a6271a6","6727c853","c7aa0805","e7ce2e8e","a8b41954","23e29dc2","8369a2f0","f81435c1","0837f970","5ca1640c","3b2e3d4f","80b0395a","23cd6386","da46387a","f17403e0","f3471e22","efdad603","d11d9885","a3c09465","99b9acc7","86255a6f","cecd5f6c","9f5efdad"]).has(id);
  const thirteenthBlock=new Set(["40d30007","ad9ccc7e","11dd833c","2059379a","eadc8284","26ca7af9","a5bf2a58","572e4a68","9d5d85e9","7b92e1f5","82e5f1c8","9d07a9c4","05ff2468","b58bdea5","63c7fdd5","ebd28c9a","47a12314","96b1dbf3","02e80bb8","38eaa4be","dabfd662","b0edaded","ec62cf87","eae455ab","b80ddcd8","0d169d3b","f79a1290","e32dcb79","7118aae0","3561d36d","c4891115","749c7246","4f3af70b","0abefcf9","ac9e9a12","27cd59b9","cea94ad5","6ee15e47","f3ff959c","fe13ac06","d4e38692","14cd5f0a","62bcdc3d","6e043187","335e0179","8ab2b0c6","20abd0cb","d355ae08","b51d96e9","36d1c6be"]).has(id);
  const bulkBlock=new Set(["44eb4e71","c08832f3","5767101b","9ca5d6a4","92e6bc4b","bd94df41","d5fceaa4","462d2fd6","d8071f95","fc60a53a","471253b5","ca3f6978","a4e7b114","29babd43","7d24bd72","0c445e17","ade02c3e","a8684cf5","567846ce","dc5ee1d6","f1899875","22aae3ab","00743d3f","c4045df9","899e96d6","eff0502d","d3a30cc4","766549f2","a3a41465","45cfbdc7","336a5f14","013b2a1d","a06d2fad","a0f5251b","985f96e1","b63cc037","1e055222","79047cef","f75840c2","4733cb13","7d6cbfcb","1c21f8ef","293c3967","7c57227c","12a5f302","bd53bcae","75fe9be5","20de1916","110775e8","4deceef7","b5c06a1b","3956f34a","7eb3e439","5f424a3f","cf79adfa","4a64008c","756b3b92","d4176a94","270f11ba","f4398508","d67294df","caceff15","af57b299","3f2d8862","bc344874","dcc8dde7","121c4cc2","76aba58f","b2a3f23b","5fcfe2ca","a55e9f51","91d1c030","87b10874","77c30f5a","85e212ac","e3d4f386","d19409c1","ca9e9b09","d9b95809","f633bf1f","febc2651","d9c33b42","87c8930a","b703ccd4","cfd7579b","3d9720a0","bfa9f32c","cebafea3","f18deb04","949fb128","3e3c4d0c","2de6dbbb","a1ef5126","d62d5271","86d2b9c9","b232fd9a","6965ffd9","7ad4ce45","be6dfbee","0418aa57","e8b5ffb1","b5cb4f5a","1f5d83a3","490308a3","56f00a03","29ced825","4b74ff42","37f952c8","d690b5b4","8bbf171e","e9044a3f","08cdfd8c","fedd31a6","bb3812aa","74f98a46","9f5251ec","4ff4145f","ab1b0177","e7527bf6","e1d4e75b","436657bf","75c1cf5d","2c4753b5","52131afb","22b170e2","de7ab6fd","cfce3580","87bacdf3","01adbc6b","095269f0","f756040c","52564d8d","69b56f6b","122174b3","1240d406","698bc651","f3ad841d","3bd1c490","6f0d5b2d","e3bd40e7","d6d7aafc","ca124f7e","b778166e","50f1d793","12bbfb14","163a1b5b","db00110b","7efdfa66","92e98053","29101d4e","f404be00","df42d003","04b9fb7e","5274f427","54d9ff6c","5bf2bf6d","21d9241a","a07f8a63","4bc63f5d","997b9154","4c7cf2a6","fff181d6","d0abd278","99400add","7e137ac2","50296fa4","cecc7b77","d5f9e518","4d5c8855","9777aa5e","6dbd9eb4","c8f73fe6","bbcac462","04f98ef3","bf5d7731","588d11ac","a82d96a7","eadd7b34","a1bad435","b3741454","c47a398a","1938ca93","fe49491a","a80194e4","f877d0d5","c972e1c8","13394ed9","6c10e27a","a800a317","144804a2","6353d2eb","c30aee7d","689ed41a","6b886c0a","03e3bb1a","4735224f","4f163db4","8f15eab3","37b7c7ee","a3b1dbb5","0a1a9dbd","8b1b918e","79e93537","2438a43a","781bbcea","cc829882","9e0d057a","24ab49da","3efe6f32","929f5740","543f1683","f23bab32","ae23c84e","914ddffc","4ca69cf6","7158fb4d","0ca4bda7","d3f4b833","2e2ac536","4796556c","c4c31a06","e62d8f4c","619e1208","1282b975","1e077f50","36852fd0","1e98d236","28c64dff","130584ab","1ce4032d","5bf45acc","0612f4ea","f2c43554","792e14b0","4cea9473","8a6029c1","274a0679","da918a46","45b9284f","8a683864","8464c16c","ae0cb01b","565e1bf9","832c73fe","6263bfb9","92724b55","104aadfb","218bac8f","3232ac29","41e56085","d6ac534a","3aa73ea9","3d067aed","8bdd0b57","321413ec","cd748124","a4b1a6d4","e03198c0","7dea40e1","f1201ac9","18a589a4","f45915e1","2d7ff377","7240349a","d700cc44","135aad77","16b4f2b7","e2a27482","90e6420b","e2f7913a","38d560dc","c09e0988","f3e5905a","f5946080","b38231b9","95e523a8","4fccc75e","9a3de5b0","f6aa99f7","77fb0ffc","7c65803e","0b542143","00f83fcf","5d20ba12","1f856e8b","2d8c4ff4","563acf85","862cfca6","af0c3282","1dc880eb","78d8224c","e4782e20","9300a75a","16a223d3","fd329e4c","e687967b","caee41c3","91a31a16","c0730452","cf1d97df","f6a1a557","07036740","ec443e97","4dba30d0","ee416ddb","1cab2b4a","c4959c55","d71fba47","1e71b103","a741ef65","56438fde","5e2763e2","3777221a","787a136c","0726dfe5","aa9291f7","3e8f2c73","26c4ad0a","5783830d","0b4aeb6b","1a7910ee","d9a3f296","7ec9bc57","c1e90e69","d1b9cb6a","36561fba","42af110b","84fd3261","c7dd1f95","e1ecf0d7","c4b0be70","7a8e1012","80c85ee2","9545f9ea","a76e3343","210bd0c7","58eaff40","635ecca1","007df573","2d8cbec5","ff739b9d","92f8faf7","c4a70e28","ff8adae6","38de401f","06f7582f","ab89d518","e981f366","4da445d8","7c6472aa","cc3471f0","54624904","48b59c63","a9636083","68f98234","8a6437e0","4bd1ba27","7a49183f","edca343b","cd57438c","f0046518","1f3a3ac4","09be5e9b","6dc7ad2c","e9ebf532","cb37b398","2acbabb9","2ddb4680","50828d30","8f9a90c1","0ef96e9d","6733fd9f","cf781edf","e4fdcb4b","f45a3a98","91fe7397","ee03b126","1049aa43","27d6d2cb","a3416910","6625663c","ab945d9e","68f70223","d422243d","944cb29a","7e1d4b60","c8bb7a61","ff357cbf","4c27d7cb","de85387d","406f7148","60a5946a","c19b02f3","1bcbbf6d","8b261828","9c67d370","99eb06ad","c23f3f16","a39dbc78","f0ee3b66","a4a50fb6","549936fa","d5b75bf1","6bb3470c","e2b2ad6b","09470a8d","dd66643d","914b54d3","2d119d2c","599aca08","f19122c4","3e7f896f","884e7f11","2c379d1a","ead5c648","777dc048","49a2ec20","23718d13","45364772","4fd495ea","d0bf135f","1e1bd08d","7ea257ad","e592d89f","5ae611c5","9f994bb9","a47da29d","6122dec9","50e616c0","f3b9c6bd","989f41ed","04b42817","56107a5c","5ef0a658","b43a3c9c","7e79c88f","e4151f02","08376a83","a755c215","0009ba89","2ead1b7f","31d49bc5","e2ab3efb","3bc2507d","72b687f8","717224f4","8ee28835","5427a153","22efdf27","d9cec8c0","5fc845bb","96485e86","57486362","20cb7a93","db5a1940","d51c6c49","d88b842b","545eca2b","8d14ede5","af176c99","d94552ae","6fb981b7","b0a546a2","79186069","65a2f1e7","0239b34a","1f746ce0","a7216074","fce178a2","21a329e1","a2191d76","d9e66b7b","98e1a6f9","bd52536e","e1ee0f9e","ff38ad68","7b09eaf5","914d63bb","d8bdee3b","b699edc3","88bc9673","9c1cd061","74270963","7ca9d343","8a7d57c8","57941c5b","0283e5f9","0164658c","1dd09c8a","aa288727","7823b284","b608aeee","14af3ca2","116c23f2","0f37d1b1","a0823c92","d9003575","dcf91d45","40c8c03a","f2a3f2d3"]).has(id);
  const recentBlock=tenthBlock||eleventhBlock||twelfthBlock||thirteenthBlock||bulkBlock;
  const ninthBlock=new Set(["e9171624","139f4760","230914ae","492baa6a","5c4b46ac","613fd634","02d26112","17a38a1a","3e3bdd01","66b920a2","acf2f366","c45df731","fd6943f2","2aea43bf","719c2ff2","7675fcde","84501a1d","8d22ef07","b5140cc6","d3cb781c","f77de684","023da9e5","144d4fe7","1a270dbb","7f304273","90e08c1f","b85b7f37","ba5f2f49","e89c191e","08ee2674","0d6fc3ce","4417667e","cd13d12c","f517ad9d","021a682f","3dc092d3","5320c31e","d5fc8241","faa6f4ea","10640aab","24a2f648","7095732c","a8cb6258","cf51a63d","e2478cf0","fc9a3a15","ff2cafed","0019f4da","0256d0f4","7163e39b"]).has(id);
  const eighthBlock=new Set(["5e2d16fa","8989fa98","c54fce9e","08a50ac2","2001b4ff","2e85b91e","63b8cc84","b7fb35ac","1afa368a","764ee365","e7a0f9f7","023c7b55","10f91d43","11ac5d14","13a12898","1e0746db","3b221895","6efded1f","894713c2","b85dd9c8","c94d2078","8f9c5277","d0428d35","f2c016d8","f3573601","43e497dd","bfabfb59","c713be68","cee7c676","0a3e46d8","2034bb05","25f82a4e","7909fd89","7f764cdd","b2712740","bb542fa3","49175410","58127548","a4434508","d42e9dec","e77338ea","6d750a3a","be58d70e","066c72b5","0a381912","148021b1","3eab34a6","539ef058","6c56511f","9c1ddb1a"]).has(id);
  const seventhBlock=new Set(["6940cdc6","7afada35","9d087165","c5d0aeac","31f2034c","56b89e2f","8baa6814","bd96d77c","ea672eb6","2e048a0f","6d1f3887","bc0b1fa0","dc11d368","662fd47d","a0eb0dbf","c4f8f0bd","d0aebf79","e3533c4e","eb8c4151","ecaa570c","3263db6e","7163bdf2","b9d69dd5","05b8f299","1ac25544","5201da41","92a8a79f","e7b9a07a","f51514b6","277cc51b","3461fc3b","8870a48e","8c3a8471","afcb6728","b7dc9da2","0e034f7f","59fe40f5","851629c7","2ef7037d","cdbafc9d","f0bd7737","20cbf91e","4652e1c8","6aacd6c6","96bf0157","a96f6ea5","aa89aca5","e2392a0e","f9b4f26e","03c3316c"]).has(id);
  const sixthBlock=new Set(["f157b86d","0bbd53b4","4551e99d","5698e38d","6ca4876b","8afa8613","3eaa8af0","9e9766a9","e2ff2e5d","2289bc2a","844a8ace","ec4985b6","398b76fd","6179889e","6de40968","8941a013","dbde3ba7","363b67c8","821a1110","9a4f199a","b2036e77","f9d646ec","52b5ca63","bcf43737","4d7298d6","d6f8030a","0a49de64","b5d9294b","10d9f406","4c46839e","6974d170","83b57c2a","868f9e53","a454d1f7","b0f64e28","b179a251","cd17500a","1fd0fa66","461a9fb1","5b8f62f4","646c3f74","68240ccc","c2b6a2eb","1a5f0504","1e69c894","2b73a07a","2f8650d5","bc2e41f6","c8f6c2c8","e5e03436"]).has(id);
  const fifthBlock=new Set(["afd3606a","ed382263","74f99433","d005d6b4","1bf58ec9","58c97f3e","928a2ee1","cdebea26","121d8c72","5c24256e","d28e4eac","17a7623b","4a137abd","4e5f32a8","c5aabc8f","87c60734","8d84988d","378cd4cd","390ba849","b5482ca2","2352bcc3","d412aa86","f40776ff","1dbfb70d","7917fe21","86992d7e","cde8d62c","518234b2","5a46d3ec","65a09b03","101de919","2a008c71","5bb26ad2","811ae49c","b68c905b","d522f749","0e84c352","45b14252","8048e4c3","e331d159","07916ba7","3c87fd70","5f87e146","874d229c","91e6e6ea","0c3c4740","448e6e60","105e7b12","21fd1a15","a98e9cc2"]).has(id);
  const fourthBlock=new Set(["2d07149f","36d77153","a8c1bc08","e418d3bf","e7c9c52d","1c7676d2","20f1ba71","318de8be","0b9bd53d","9c4078d6","f03c4d8f","0b07741b","1aa76b78","78c814f7","a01dab75","628bc06c","f3b3bfb8","470c94df","487e7640","5de13a6c","7313dc2b","77cde59d","89f3e6c1","858bc289","c3eed451","2e61a0dd","717b418a","a725c05c","6251d1eb","4a8b994b","ce6679ec","f908a351","fa676126","30f8b9bc","8aed7cd7","1e92c9b5","48dc88b8","5b7ec0f1","d685db02","6a27f2f3","bb6ebc39","1f97be13","6be36f85","db356390","f73a7afe","821169b0","bd40c0d6","24148aaa","3166236f","a897b560"]).has(id);
  const thirdBlock=new Set(["02ff52dc","14db1474","1e632dcb","fc1184dd","01b0db08","80eca9b5","7b48ecc8","bc10d95b","07dae5ac","fca7ba7a","cc6ce6a7","1019c3ba","cca38b5d","cbf3d8f5","884e383e","abff8a31","fef37696","a809a234","9e107d32","b19592a1","f981d0d8","e60b5985","4ff876e0","e1118501","7b93fdf3","160448b2","82a08732","5e29e87b","d60e12de","8adb159b","b43ef192","e675f448","d1fb37a2","2e5c6539","8b82e7ad","a612318b","c3c4d755","74bd818a","b2dfb173","c0884625","d6126b3e","d4770166","90c694ca","066ccd6a","f2d429dd","7d2d16b8","134e78f4","3eac3439","532e61a8","12b43d83"]).has(id);
  const secondBlock=recentBlock||new Set(["84679606","2d1946cf","e34dfce6","907c85e1","88854e3d","d039b88b","ab3bad21","4638fc33","5a163e9b","d8a1534d","fdd17b51","8fe28d11","2d7d0138","e797e4ee","c05d0c9b","bcba5d33","285aea51","24ed118c","015995b9","920f8480","e8cdc37e","304a152d","2164148b","1fc5acce","e6447465","dff12745","cd5defa9","e3032f21","1135d9fc","1a64dd73","8a26b913","9c5ee521","fe87facb","54fe56e4","3aca040a","a3238e88","89199046","728e8d5a","a45d403f","62fed93e","97341e5e","465f2cf9","0e0a997f","5c117312","d2a96bf5","f017ae01","0f15fa6e","9f8e1e48","7ac1054e","92b7029f","02ff52dc","14db1474","1e632dcb","fc1184dd","01b0db08","80eca9b5","7b48ecc8","bc10d95b","07dae5ac","fca7ba7a","cc6ce6a7","1019c3ba","cca38b5d","cbf3d8f5","884e383e","abff8a31","fef37696","a809a234","9e107d32","b19592a1","f981d0d8","e60b5985","4ff876e0","e1118501","7b93fdf3","160448b2","82a08732","5e29e87b","d60e12de","8adb159b","b43ef192","e675f448","d1fb37a2","2e5c6539","8b82e7ad","a612318b","c3c4d755","74bd818a","b2dfb173","c0884625","d6126b3e","d4770166","90c694ca","066ccd6a","f2d429dd","7d2d16b8","134e78f4","3eac3439","532e61a8","12b43d83","2d07149f","36d77153","a8c1bc08","e418d3bf","e7c9c52d","1c7676d2","20f1ba71","318de8be","0b9bd53d","9c4078d6","f03c4d8f","0b07741b","1aa76b78","78c814f7","a01dab75","628bc06c","f3b3bfb8","470c94df","487e7640","5de13a6c","7313dc2b","77cde59d","89f3e6c1","858bc289","c3eed451","2e61a0dd","717b418a","a725c05c","6251d1eb","4a8b994b","ce6679ec","f908a351","fa676126","30f8b9bc","8aed7cd7","1e92c9b5","48dc88b8","5b7ec0f1","d685db02","6a27f2f3","bb6ebc39","1f97be13","6be36f85","db356390","f73a7afe","821169b0","bd40c0d6","24148aaa","3166236f","a897b560","afd3606a","ed382263","74f99433","d005d6b4","1bf58ec9","58c97f3e","928a2ee1","cdebea26","121d8c72","5c24256e","d28e4eac","17a7623b","4a137abd","4e5f32a8","c5aabc8f","87c60734","8d84988d","378cd4cd","390ba849","b5482ca2","2352bcc3","d412aa86","f40776ff","1dbfb70d","7917fe21","86992d7e","cde8d62c","518234b2","5a46d3ec","65a09b03","101de919","2a008c71","5bb26ad2","811ae49c","b68c905b","d522f749","0e84c352","45b14252","8048e4c3","e331d159","07916ba7","3c87fd70","5f87e146","874d229c","91e6e6ea","0c3c4740","448e6e60","105e7b12","21fd1a15","a98e9cc2","f157b86d","0bbd53b4","4551e99d","5698e38d","6ca4876b","8afa8613","3eaa8af0","9e9766a9","e2ff2e5d","2289bc2a","844a8ace","ec4985b6","398b76fd","6179889e","6de40968","8941a013","dbde3ba7","363b67c8","821a1110","9a4f199a","b2036e77","f9d646ec","52b5ca63","bcf43737","4d7298d6","d6f8030a","0a49de64","b5d9294b","10d9f406","4c46839e","6974d170","83b57c2a","868f9e53","a454d1f7","b0f64e28","b179a251","cd17500a","1fd0fa66","461a9fb1","5b8f62f4","646c3f74","68240ccc","c2b6a2eb","1a5f0504","1e69c894","2b73a07a","2f8650d5","bc2e41f6","c8f6c2c8","e5e03436","6940cdc6","7afada35","9d087165","c5d0aeac","31f2034c","56b89e2f","8baa6814","bd96d77c","ea672eb6","2e048a0f","6d1f3887","bc0b1fa0","dc11d368","662fd47d","a0eb0dbf","c4f8f0bd","d0aebf79","e3533c4e","eb8c4151","ecaa570c","3263db6e","7163bdf2","b9d69dd5","05b8f299","1ac25544","5201da41","92a8a79f","e7b9a07a","f51514b6","277cc51b","3461fc3b","8870a48e","8c3a8471","afcb6728","b7dc9da2","0e034f7f","59fe40f5","851629c7","2ef7037d","cdbafc9d","f0bd7737","20cbf91e","4652e1c8","6aacd6c6","96bf0157","a96f6ea5","aa89aca5","e2392a0e","f9b4f26e","03c3316c","5e2d16fa","8989fa98","c54fce9e","08a50ac2","2001b4ff","2e85b91e","63b8cc84","b7fb35ac","1afa368a","764ee365","e7a0f9f7","023c7b55","10f91d43","11ac5d14","13a12898","1e0746db","3b221895","6efded1f","894713c2","b85dd9c8","c94d2078","8f9c5277","d0428d35","f2c016d8","f3573601","43e497dd","bfabfb59","c713be68","cee7c676","0a3e46d8","2034bb05","25f82a4e","7909fd89","7f764cdd","b2712740","bb542fa3","49175410","58127548","a4434508","d42e9dec","e77338ea","6d750a3a","be58d70e","066c72b5","0a381912","148021b1","3eab34a6","539ef058","6c56511f","9c1ddb1a","e9171624","139f4760","230914ae","492baa6a","5c4b46ac","613fd634","02d26112","17a38a1a","3e3bdd01","66b920a2","acf2f366","c45df731","fd6943f2","2aea43bf","719c2ff2","7675fcde","84501a1d","8d22ef07","b5140cc6","d3cb781c","f77de684","023da9e5","144d4fe7","1a270dbb","7f304273","90e08c1f","b85b7f37","ba5f2f49","e89c191e","08ee2674","0d6fc3ce","4417667e","cd13d12c","f517ad9d","021a682f","3dc092d3","5320c31e","d5fc8241","faa6f4ea","10640aab","24a2f648","7095732c","a8cb6258","cf51a63d","e2478cf0","fc9a3a15","ff2cafed","0019f4da","0256d0f4","7163e39b"]).has(id);
  const dec=s=>String(s??"").replace(/&(#x[\da-f]+|#\d+|amp|lt|gt|quot|apos|nbsp);/gi,(m,k)=>{if(k[0]==="#"){const n=k[1].toLowerCase()==="x"?parseInt(k.slice(2),16):parseInt(k.slice(1),10);return n>=0&&n<=0x10ffff?String.fromCodePoint(n):m}return ({amp:"&",lt:"<",gt:">",quot:'"',apos:"'",nbsp:" "})[k.toLowerCase()]??m});
  const esc=s=>String(s).replace(/&/g,"&amp;").replace(/</g,"&lt;").replace(/>/g,"&gt;").replace(/"/g,"&quot;").replace(/'/g,"&#39;");
  const clean=s=>String(s??"").replace(/\s+/g," ").trim();
  const norm=s=>clean(s).normalize("NFD").replace(/\p{M}/gu,"").toLowerCase().replace(/[^a-z0-9]+/g," ").trim();
  const attr=(s,k)=>{const a=[...s.matchAll(/\s+([^\s=/>]+)\s*=\s*(?:"([^"]*)"|'([^']*)'|([^\s>]+))/g)].find(a=>a[1].toLowerCase()===k);return a?dec(a[2]??a[3]??a[4]):""};
  const heads=[...html.matchAll(/<head\b[^>]*>[\s\S]*?<\/head\s*>/gi)];
  if(heads.length!==1)throw Error(id+": expected one head");
  const head=heads[0][0];const canonicalTags=[...head.matchAll(/<link\b[^>]*>/gi)].map(m=>m[0]).filter(t=>attr(t,"rel").toLowerCase().split(/\s+/).includes("canonical"));const canonical=canonicalTags.length===1?attr(canonicalTags[0],"href"):"";
  if(!new RegExp("^https://www\\.tallermap\\.es/talleres/[^/?#]+-"+id+"$").test(canonical))throw Error(id+": invalid canonical");
  const robots=[...head.matchAll(/<meta\b[^>]*>/gi)].map(m=>m[0]).filter(t=>attr(t,"name").toLowerCase()==="robots");
  if(robots.length!==1||!/\bindex\b/.test(attr(robots[0],"content"))||/\bnoindex\b/.test(attr(robots[0],"content")))throw Error(id+": non-indexable, no edits");
  const scripts=[...head.matchAll(/<script\b[^>]*>[\s\S]*?<\/script\s*>/gi)];
  const sd=scripts.filter(m=>attr(m[0].match(/^<script\b[^>]*>/i)[0],"id")==="datos-estructurados-taller");
  if(sd.length!==1)throw Error(id+": no unique business schema");
  const script=sd[0][0],opening=script.match(/^<script\b[^>]*>/i)[0];
  const schema=JSON.parse(script.slice(opening.length,script.lastIndexOf("</")));
  if((schema["@type"]!=="AutoRepair"&&!(["a809a234","52b5ca63"].includes(id)&&schema["@type"]==="AutoDealer"))||schema.url!==canonical||!schema.name||!schema.address?.addressLocality)throw Error(id+": wrong business schema");
  const h1s=[...html.matchAll(/<h1\b[^>]*>[\s\S]*?<\/h1\s*>/gi)];
  if(h1s.length!==1||norm(dec(h1s[0][0].replace(/<[^>]+>/g,"")))!==norm(schema.name))throw Error(id+": H1 and schema name mismatch");
  let name=clean(schema.name).replace(/,?\s+\bS\.?\s*L\.?\s*U?\.?(?=\s*(?:-|$))/gi,"").replace(/\s*-\s+/g," - ").replace(/\s+/g," ").trim();
  let local=clean(schema.address.addressLocality.split("/").at(-1)).replace(/^València$/i,"Valencia");
  if(secondBlock&&norm(local)==="castellon de la plana")local="Castellón de la Plana";
  if((recentBlock||fifthBlock||eighthBlock)&&norm(local)==="javea")local="Jávea";
  if(eighthBlock&&norm(local)==="naquera")local="Náquera";
  if(ninthBlock&&id==="3dc092d3")name="Mecauto Premium";
  if(eighthBlock&&id==="08a50ac2")name="Turbo Inyección Castalia";
  if(sixthBlock&&id==="4c46839e")name="Bosch Car Service Cortijo Sánchez";
  if(secondBlock&&id==="bcba5d33")name="Electronic Diesel Center";
  if(secondBlock&&id==="5a163e9b")name="Confortauto Neumáticos Soledad Carrus";
  if(recentBlock&&id==="fde97c66")name="Confortauto Neumáticos Soledad Torrellano";
  if(recentBlock&&id==="e5cc5e9c")name="Tallers Roimar";
  if(recentBlock&&id==="55855b6b")name="Santafaz HD Service";
  if(recentBlock&&norm(local)==="alquerias del nino perdido")local="Alquerías del Niño Perdido";
  if(eleventhBlock&&norm(local)==="el port de sagunt")local="Puerto de Sagunto";
  if(eleventhBlock&&id==="2ed78a5d")name="Tallers Damart";
  if(eleventhBlock&&id==="3eb11b96")name="Confortauto Neumáticos Soledad Ribarroja";
  if(twelfthBlock&&id==="dd316675")name="Confortauto Neumáticos Sebastián";
  if(twelfthBlock&&id==="42844459")name="Dirtec";
  if(twelfthBlock&&id==="efdad603")name="Autocsa";
  if(twelfthBlock&&id==="27224132")name="Coseplauto";
  if(thirteenthBlock&&id==="a5bf2a58")name="Feu Vert Castellón Ciudad del Transporte";
  if(thirteenthBlock&&id==="ebd28c9a")name="Segorauto Driver Center";
  if(thirteenthBlock&&id==="b0edaded")name="Euromaster Sagunto Neumáticos Miguel e Hijos";
  const locAliases=[norm(local),...(bulkBlock&&norm(local)==="javea"?["xabia"]:[]),...(bulkBlock&&norm(local)==="sagunto"?["sagunt"]:[]),...(bulkBlock&&norm(local)==="calp"?["calpe"]:[]),...(bulkBlock&&norm(local)==="ontinyent"?["onteniente"]:[]),...(bulkBlock&&norm(local)==="riba roja de turia"?["ribarroja","riba roja"]:[]),...(bulkBlock&&norm(local)==="benicasim"?["benicassim"]:[]),...(twelfthBlock&&norm(local)==="javea"?["xabia"]:[]),...(eleventhBlock&&norm(local)==="riba roja de turia"?["ribarroja","riba roja"]:[]),...(recentBlock&&norm(local)==="el verger"?["el vergel"]:[]),...(ninthBlock&&norm(local)==="sagunto"?["sagunt"]:[]),...(ninthBlock&&norm(local)==="calp"?["calpe"]:[]),...(seventhBlock&&norm(local)==="benicasim"?["benicassim"]:[]),...(seventhBlock&&norm(local)==="ontinyent"?["onteniente"]:[]),...(norm(local)==="alcoy"?["alcoi"]:[]),...(secondBlock&&norm(local)==="castellon de la plana"?["castellon","castello"]:[]),...(norm(local)==="vinaros"?["vinaroz"]:[])];
  const base=locAliases.some(c=>(" "+norm(name)+" ").includes(" "+c+" "))?name:`${name} en ${local}`;
  const contact=!!schema.telephone&&/href=["']tel:/i.test(html);
  const hours=Array.isArray(schema.openingHoursSpecification)&&schema.openingHoursSpecification.length>0&&/<dl\b[^>]*class=["'][^"']*taller-horario-visible/i.test(html);
  const serviceBlock=html.match(/<div\b[^>]*id=["']taller-servicios["'][^>]*>([\s\S]*?)<\/div>/i)?.[1]??"";
  const services=[...serviceBlock.matchAll(/<span\b[^>]*>([^<]*)<\/span>/gi)].map(m=>norm(dec(m[1])));
  const options=[
    ["servicio oficial nissan","servicio oficial Nissan"],["enganches remolque","enganches de remolque"],["reparacion remolques","reparación de remolques"],["vehiculos industriales","vehículos industriales"],["vehiculos hibridos y electricos","vehículos híbridos y eléctricos"],
    ["neumaticos","neumáticos"],["chapa y pintura","chapa y pintura"],["cambio de aceite y filtros","cambio de aceite y filtros"],["revision y mantenimiento programado","mantenimiento"],["mecanica general","mecánica general"],["mecanica rapida","mecánica rápida"],["diagnosis electronica","diagnosis electrónica"],["revision pre itv","revisión pre-ITV"],["reparacion de motor","reparación de motor"],["frenos","frenos"],["electricidad del automovil","electricidad del automóvil"],["alineacion y direccion","alineación de dirección"],["reparacion de carroceria","reparación de carrocería"],["equilibrado de ruedas","equilibrado de ruedas"],["aire acondicionado","aire acondicionado"],["baterias","baterías"],["caja de cambios","caja de cambios"]
  ].filter(([k])=>services.includes(k)).map(([,label])=>label);
  if(secondBlock){
    const extra=[["inyeccion diesel","inyección diésel"],["centralitas y electronica","centralitas y electrónica"],["turbo","turbo"],["servicio oficial seat","servicio oficial SEAT"],["servicio cupra","servicio CUPRA"],["recambios originales","recambios originales"],["garantia oficial y campanas de marca","garantía oficial"],["garantia oficial","garantía oficial"]].filter(([k])=>services.includes(k)).map(([,label])=>label);
    options.push(...extra);
  }
  if(recentBlock||thirdBlock||fourthBlock||fifthBlock||sixthBlock||seventhBlock||eighthBlock||ninthBlock){
    const extra=[["venta vehiculos nuevos","venta de vehículos nuevos"],["venta vehiculos ocasion","venta de vehículos de ocasión"],["venta de vehiculos nuevos","venta de vehículos nuevos"],["venta de vehiculos de ocasion","venta de vehículos de ocasión"],["vehiculos clasicos","vehículos clásicos"],["motores refrigerados por aire","motores refrigerados por aire"],["llaves y codificacion","codificación de llaves"],["reprogramacion centralita","reprogramación de centralita"],["sistema de refrigeracion","sistema de refrigeración"],["lunas y cristales","lunas y cristales"]].filter(([k])=>services.includes(k)).map(([,label])=>label);
    options.push(...extra);
    if(id==="a809a234"&&services.includes("venta vehiculos nuevos")&&services.includes("venta vehiculos ocasion")&&services.length===2)schema["@type"]="AutoDealer";
  }
  if(recentBlock||fourthBlock||fifthBlock||sixthBlock||seventhBlock||eighthBlock||ninthBlock){
    const extra=[["inyeccion","inyección"],["suspension y amortiguadores","suspensión y amortiguadores"],["vinilos y rotulacion","vinilos y rotulación"],["tapiceria","tapicería"],["motocicletas","motocicletas"],["electromecanica","electromecánica"],["correa de distribucion","correa de distribución"],["tuning y personalizacion","personalización"],["vehiculo de sustitucion","vehículo de sustitución"],["vehiculo sustitucion","vehículo de sustitución"],["lavado y detailing","lavado y detailing"]].filter(([k])=>services.includes(k)).map(([,label])=>label);
    options.push(...extra);
  }
  if(recentBlock||fifthBlock||sixthBlock||seventhBlock||eighthBlock||ninthBlock){
    const extra=[["grua y asistencia en carretera","asistencia en carretera"],["diesel","diésel"],["descarbonizacion motor","descarbonización del motor"],["caja cambios automatica dsg","cambios automáticos DSG"],["inyeccion gasolina","inyección de gasolina"],["restauracion vehiculos","restauración de vehículos"],["reparacion llantas","reparación de llantas"],["pulido restauracion faros","pulido y restauración de faros"],["calefaccion y climatizacion","climatización"]].filter(([k])=>services.includes(k)).map(([,label])=>label);
    options.push(...extra);
  }
  if(recentBlock||sixthBlock||seventhBlock||eighthBlock||ninthBlock){
    const extra=[["furgonetas","furgonetas"],["homologaciones","homologaciones"],["instalacion accesorios","instalación de accesorios"],["recambios","recambios"]].filter(([k])=>services.includes(k)).map(([,label])=>label);
    options.push(...extra);
    if(id==="52b5ca63"&&services.length===1&&services.includes("venta vehiculos ocasion"))schema["@type"]="AutoDealer";
  }
  if(recentBlock||seventhBlock||eighthBlock||ninthBlock){
    const extra=[["sistemas adas y ayudas a la conduccion","sistemas ADAS"],["tintado lunas","tintado de lunas"],["autocaravanas","autocaravanas"],["neumaticos de competicion","neumáticos de competición"],["servicio oficial ford","servicio oficial Ford"],["carroceria rapida","carrocería rápida"],["instalacion y mantenimiento glp","instalación y mantenimiento de GLP"],["alternador y motor de arranque","alternador y motor de arranque"],["pantallas multimedia y navegacion","multimedia y navegación"]].filter(([k])=>services.includes(k)).map(([,label])=>label);
    options.push(...extra);
  }
  if(recentBlock||eighthBlock||ninthBlock){
    const extra=[["filtro particulas dpf fap","filtros de partículas DPF/FAP"],["instalacion y mantenimiento glp","instalación y mantenimiento de GLP"]].filter(([k])=>services.includes(k)).map(([,label])=>label);
    options.push(...extra);
  }
  if(recentBlock||ninthBlock){
    const extra=[["soldadura","soldadura"],["sistema de direccion","sistema de dirección"]].filter(([k])=>services.includes(k)).map(([,label])=>label);
    options.push(...extra);
  }
  if(recentBlock){
    const special=[["servicio oficial volkswagen","servicio oficial Volkswagen"],["servicio oficial bmw","servicio oficial BMW"],["servicio oficial man","servicio oficial MAN"],["montaje de accesorios","montaje de accesorios"],["embrague","embrague"],["escape y catalizador","escape y catalizador"],["vehiculos 4x4","vehículos 4x4"]];
    options.push(...special.filter(([k])=>services.includes(k)).map(([,label])=>label));
  }
  if((eleventhBlock||twelfthBlock||thirteenthBlock||bulkBlock)&&services.includes("caja de cambios automatica dsg"))options.push("cambios automáticos DSG");
  if(bulkBlock){
    const labels=[["desabollado sin pintura","desabollado sin pintura"],["sistema scr adblue","sistemas SCR/AdBlue"],["preparacion de vehiculos","preparación de vehículos"],["montaje accesorios","montaje de accesorios"],["servicio oficial volkswagen","servicio oficial Volkswagen"],["servicio oficial bmw","servicio oficial BMW"],["servicio oficial man","servicio oficial MAN"]];
    options.push(...labels.filter(([k])=>services.includes(k)).map(([,label])=>label));
  }
  const chosen=[...new Set(options)];
  // Prefer one or two distinctive services without repeating the business name.
  const relevant=chosen.filter(x=>!(" "+norm(base)+" ").includes(" "+norm(x)+" "));
  let selected=relevant.length?relevant:chosen;
  if(secondBlock){
    let preferred=[];
    if(ninthBlock&&["613fd634","f517ad9d"].includes(id))preferred=["inyección diésel","inyección de gasolina","diagnosis electrónica"];
    else if(ninthBlock&&id==="17a38a1a")preferred=["vehículos industriales","soldadura","reparación de carrocería"];
    else if(ninthBlock&&id==="2aea43bf")preferred=["chapa y pintura","vehículos clásicos","tintado de lunas"];
    else if(ninthBlock&&id==="7675fcde")preferred=["vinilos y rotulación","chapa y pintura","reparación de carrocería"];
    else if(ninthBlock&&id==="84501a1d")preferred=["recambios originales","garantía oficial","chapa y pintura"];
    else if(ninthBlock&&["c45df731","b5140cc6","b85b7f37","021a682f","7095732c","24a2f648"].includes(id))preferred=["neumáticos","alineación de dirección","reparación de llantas","motocicletas"];
    else if(ninthBlock&&["e9171624","230914ae","d3cb781c","f77de684","3dc092d3"].includes(id))preferred=["chapa y pintura","reparación de carrocería","tapicería"];
    else if(ninthBlock&&id==="90e08c1f")preferred=["mecánica rápida","revisión pre-ITV"];
    else if(ninthBlock&&id==="719c2ff2")preferred=["inyección","diagnosis electrónica","electricidad del automóvil"];
    else if(ninthBlock&&id==="fd6943f2")preferred=["reparación de motor","caja de cambios","diagnosis electrónica"];
    else if(ninthBlock&&["8d22ef07","faa6f4ea","e2478cf0"].includes(id))preferred=["diagnosis electrónica","electricidad del automóvil"];
    else if(ninthBlock&&id==="144d4fe7")preferred=["diésel","suspensión y amortiguadores"];
    else if(ninthBlock&&["a8cb6258","0019f4da","7163e39b"].includes(id))preferred=["suspensión y amortiguadores","diagnosis electrónica","alineación de dirección"];
    else 
    if(eighthBlock&&id==="08a50ac2")preferred=["inyección diésel","filtros de partículas DPF/FAP","diagnosis electrónica"];
    else if(eighthBlock&&id==="63b8cc84")preferred=["sistema de refrigeración","aire acondicionado"];
    else if(eighthBlock&&["13a12898","894713c2","148021b1"].includes(id))preferred=["inyección diésel","inyección de gasolina","diagnosis electrónica"];
    else if(eighthBlock&&["11ac5d14","3b221895","b85dd9c8","b2712740","7909fd89"].includes(id))preferred=["chapa y pintura","reparación de carrocería","vehículos industriales","pulido y restauración de faros"];
    else if(eighthBlock&&["f2c016d8","0a3e46d8","6d750a3a"].includes(id))preferred=["vehículos industriales","furgonetas","mantenimiento"];
    else if(eighthBlock&&id==="c713be68")preferred=["electricidad del automóvil","vehículos industriales","diagnosis electrónica"];
    else if(eighthBlock&&id==="bb542fa3")preferred=["instalación y mantenimiento de GLP","enganches de remolque"];
    else if(eighthBlock&&id==="539ef058")preferred=["asistencia en carretera","chapa y pintura","diagnosis electrónica"];
    else if(eighthBlock&&["5e2d16fa","2e85b91e","d0428d35","cee7c676","9c1ddb1a","43e497dd"].includes(id))preferred=["neumáticos","alineación de dirección","mecánica rápida","cambio de aceite y filtros"];
    else if(eighthBlock&&id==="10f91d43")preferred=["centralitas y electrónica","diagnosis electrónica"];
    else 
    if(seventhBlock&&id==="56b89e2f")preferred=["lunas y cristales","sistemas ADAS","tintado de lunas"];
    else if(seventhBlock&&id==="8baa6814")preferred=["neumáticos de competición","turbo","diagnosis electrónica"];
    else if(seventhBlock&&["eb8c4151","8870a48e","bd96d77c"].includes(id))preferred=["vehículos industriales","asistencia en carretera","neumáticos"];
    else if(seventhBlock&&id==="ecaa570c")preferred=["servicio oficial Ford","carrocería rápida","diagnosis electrónica"];
    else if(seventhBlock&&["2e048a0f","6aacd6c6","0e034f7f"].includes(id))preferred=["recambios originales","garantía oficial","diagnosis electrónica"];
    else if(seventhBlock&&id==="8c3a8471")preferred=["sistemas ADAS","suspensión y amortiguadores"];
    else if(seventhBlock&&["31f2034c","d0aebf79","96bf0157","03c3316c","20cbf91e"].includes(id))preferred=["chapa y pintura","reparación de carrocería","pulido y restauración de faros"];
    else if(seventhBlock&&["4652e1c8","92a8a79f","7163bdf2"].includes(id))preferred=["electricidad del automóvil","diagnosis electrónica"];
    else if(seventhBlock&&id==="dc11d368")preferred=["inyección","electricidad del automóvil"];
    else if(seventhBlock&&id==="7afada35")preferred=["lavado y detailing","mecánica general"];
    else if(seventhBlock&&id==="ea672eb6")preferred=["inyección diésel","diagnosis electrónica","caja de cambios"];
    else if(seventhBlock&&id==="277cc51b")preferred=["mecánica rápida","cambio de aceite y filtros"];
    else if(seventhBlock&&["851629c7","2ef7037d","5201da41"].includes(id))preferred=["neumáticos","alineación de dirección","equilibrado de ruedas","cambio de aceite y filtros"];
    else 
    if(sixthBlock&&["f157b86d","4d7298d6","83b57c2a","c2b6a2eb"].includes(id))preferred=["vehículos industriales","asistencia en carretera","homologaciones","furgonetas"];
    else if(sixthBlock&&["5698e38d","b5d9294b"].includes(id))preferred=["vehículos híbridos y eléctricos","suspensión y amortiguadores"];
    else if(sixthBlock&&["8941a013","dbde3ba7","4c46839e"].includes(id))preferred=["electricidad del automóvil","diagnosis electrónica"];
    else if(sixthBlock&&id==="ec4985b6")preferred=["inyección diésel","diagnosis electrónica"];
    else if(sixthBlock&&id==="3eaa8af0")preferred=["recambios originales","garantía oficial","diagnosis electrónica"];
    else if(sixthBlock&&["844a8ace","9a4f199a","461a9fb1","f9d646ec"].includes(id))preferred=["chapa y pintura","reparación de carrocería","restauración de vehículos"];
    else if(sixthBlock&&["363b67c8","52b5ca63"].includes(id))preferred=["venta de vehículos de ocasión","venta de vehículos nuevos","mecánica general"];
    else if(sixthBlock&&id==="c8f6c2c8")preferred=["instalación de accesorios","mecánica general"];
    else 
    if(fifthBlock&&["afd3606a","d28e4eac"].includes(id))preferred=["vehículos industriales","asistencia en carretera","recambios originales"];
    else if(fifthBlock&&["121d8c72","4a137abd"].includes(id))preferred=["recambios originales","vehículos híbridos y eléctricos","garantía oficial"];
    else if(fifthBlock&&id==="74f99433")preferred=["electricidad del automóvil","diagnosis electrónica"];
    else if(fifthBlock&&id==="c5aabc8f")preferred=["reprogramación de centralita","descarbonización del motor","diagnosis electrónica"];
    else if(fifthBlock&&id==="390ba849")preferred=["cambios automáticos DSG","caja de cambios","vehículos híbridos y eléctricos"];
    else if(fifthBlock&&id==="7917fe21")preferred=["lavado y detailing","mecánica general","neumáticos"];
    else if(fifthBlock&&["1dbfb70d","86992d7e","8048e4c3"].includes(id))preferred=["inyección diésel","inyección de gasolina","caja de cambios"];
    else if(fifthBlock&&id==="b68c905b")preferred=["aire acondicionado","electricidad del automóvil"];
    else if(fifthBlock&&id==="3c87fd70")preferred=["reparación de llantas","neumáticos","alineación de dirección"];
    else if(fifthBlock&&id==="21fd1a15")preferred=["chapa y pintura","pulido y restauración de faros","vehículos clásicos"];
    else if(fifthBlock&&["1bf58ec9","5a46d3ec","cdebea26"].includes(id))preferred=["chapa y pintura","reparación de carrocería"];
    else if(fifthBlock&&["b5482ca2"].includes(id))preferred=["venta de vehículos de ocasión","mecánica general"];
    else if(fifthBlock&&id==="17a7623b")preferred=["diésel","mecánica general","chapa y pintura"];
    else if(fifthBlock&&["2352bcc3","ed382263","91e6e6ea"].includes(id))preferred=["neumáticos","alineación de dirección","cambio de aceite y filtros"];
    else 
    if(fourthBlock&&id==="487e7640")preferred=["inyección","mecánica general"];
    else if(fourthBlock&&id==="1aa76b78")preferred=["suspensión y amortiguadores","alineación de dirección","frenos"];
    else if(fourthBlock&&id==="f908a351")preferred=["vinilos y rotulación","personalización","chapa y pintura"];
    else if(fourthBlock&&id==="a897b560")preferred=["tapicería"];
    else if(fourthBlock&&id==="5b7ec0f1")preferred=["electromecánica","codificación de llaves","centralitas y electrónica"];
    else if(fourthBlock&&id==="48dc88b8")preferred=["neumáticos","motocicletas"];
    else if(fourthBlock&&["20f1ba71","a01dab75","89f3e6c1","a725c05c"].includes(id))preferred=["vehículos industriales","recambios originales","garantía oficial","diagnosis electrónica"];
    else if(fourthBlock&&["0b07741b","78c814f7","470c94df","7313dc2b","fa676126","858bc289","1f97be13","24148aaa"].includes(id))preferred=["chapa y pintura","reparación de carrocería","personalización"];
    else if(fourthBlock&&id==="3166236f")preferred=["inyección diésel","diagnosis electrónica"];
    else if(fourthBlock&&["77cde59d","821169b0","bd40c0d6"].includes(id))preferred=["vehículos híbridos y eléctricos","turbo","centralitas y electrónica","diagnosis electrónica"];
    else 
    if(thirdBlock&&id==="8adb159b")preferred=["motores refrigerados por aire","vehículos clásicos"];
    else if(thirdBlock&&id==="d4770166")preferred=["reprogramación de centralita","diagnosis electrónica"];
    else if(thirdBlock&&id==="90c694ca")preferred=["sistema de refrigeración","vehículos industriales"];
    else if(thirdBlock&&["bc10d95b","cbf3d8f5","2e5c6539","532e61a8"].includes(id))preferred=["chapa y pintura","reparación de carrocería"];
    else if(thirdBlock&&["01b0db08","07dae5ac","fef37696","e60b5985"].includes(id))preferred=["diagnosis electrónica","electricidad del automóvil"];
    else if(thirdBlock&&["7b48ecc8","abff8a31","5e29e87b"].includes(id))preferred=["recambios originales","garantía oficial","mantenimiento"];
    else if(thirdBlock&&id==="884e383e")preferred=["neumáticos","alineación de dirección","frenos"];
    else 
    if(/neumatic|tyres|wheels/.test(norm(name)))preferred=["neumáticos","alineación de dirección","equilibrado de ruedas","cambio de aceite y filtros"];
    else if(/diesel/.test(norm(name)))preferred=["inyección diésel","diagnosis electrónica","centralitas y electrónica","turbo"];
    else if(/chapa|pintura/.test(norm(name)))preferred=["chapa y pintura","reparación de carrocería"];
    else if(/electric/.test(norm(name)))preferred=["electricidad del automóvil","diagnosis electrónica","centralitas y electrónica"];
    else if(/(^| )man( |$)/.test(norm(name)))preferred=["vehículos industriales","recambios originales","mantenimiento"];
    else if(id==="e3032f21")preferred=["servicio oficial SEAT","recambios originales","diagnosis electrónica"];
    else if(id==="907c85e1")preferred=["recambios originales","diagnosis electrónica","mantenimiento"];
    else if(id==="2d1946cf")preferred=["electricidad del automóvil","mantenimiento"];
    selected=[...new Set([...preferred.filter(x=>chosen.includes(x)),...selected])];
  }
  if(recentBlock){
    const specific={
      "9a3b21d9":["electricidad del automóvil","diagnosis electrónica"],"d1cd91f6":["chapa y pintura"],"0b7121c6":["chapa y pintura","reparación de carrocería"],"e2e404ca":["diagnosis electrónica","electricidad del automóvil","inyección diésel"],"93accd36":["servicio oficial Volkswagen","recambios"],"37e73fbd":["servicio oficial MAN","vehículos industriales"],"e5cc5e9c":["vehículos industriales"],"7f436f08":["suspensión y amortiguadores","alineación de dirección"],"bcb905d5":["servicio oficial BMW","recambios"],"ca114226":["vehículos híbridos y eléctricos","diagnosis electrónica"],"b8879205":["vehículos 4x4","vehículos clásicos"],"5ec2ad40":["vehículos industriales"],"de5d259f":["motocicletas","neumáticos"],"c437c4ec":["vehículos industriales","suspensión y amortiguadores"],"55855b6b":["motocicletas"],"0f23c9da":["suspensión y amortiguadores","vehículos industriales"],"e466df27":["inyección diésel","diagnosis electrónica"],"b5cd83b9":["electricidad del automóvil"]
    };
    selected=[...new Set([...(specific[id]||[]).filter(x=>chosen.includes(x)),...selected])];
  }
  if(eleventhBlock){
    const special={
      "b5cd83b9":["electricidad del automóvil"],"a3bb10ad":["diagnosis electrónica","neumáticos"],"3eb11b96":["neumáticos","alineación de dirección","vehículos industriales"],"011aff54":["neumáticos","mecánica rápida"],"e1ee16e6":["chapa y pintura","inyección diésel","caja de cambios"],"825fd7a6":["chapa y pintura","electricidad del automóvil"],"beee33ce":["chapa y pintura","reparación de carrocería"],"ed56fa02":["lavado y detailing","mecánica general"],"3a81be35":["chapa y pintura","reparación de carrocería","lunas y cristales"],"6393f785":["caja de cambios","diagnosis electrónica"],"4698d1ef":["vinilos y rotulación","suspensión y amortiguadores"],"ca3c6fab":["cambios automáticos DSG","caja de cambios","diagnosis electrónica"],"7ad7419d":["chapa y pintura","caja de cambios","diésel"],"90f3a549":["neumáticos","alineación de dirección"],"5a4dbd6c":["neumáticos","mecánica rápida"],"cbb5ca15":["autocaravanas","reparación de motor"],"fa09fe6a":["diagnosis electrónica","neumáticos","alternador y motor de arranque"],"69e09a93":["asistencia en carretera","chapa y pintura","inyección diésel"],"b36a9763":["caja de cambios","diagnosis electrónica"],"a44e5da9":["neumáticos","alineación de dirección"],"0b6e0d24":["diagnosis electrónica","electricidad del automóvil"],"7dccea18":["reparación de motor","electricidad del automóvil"],"21f92210":["chapa y pintura","caja de cambios"],"67e47b7b":["vehículos clásicos","chapa y pintura"],"2ed78a5d":["electricidad del automóvil","centralitas y electrónica"],"4eac9506":["vehículos industriales","vehículos 4x4","inyección diésel"],"9ca4ffa5":["electricidad del automóvil","aire acondicionado"],"6999aeb4":["cambios automáticos DSG","caja de cambios","centralitas y electrónica"],"242849d5":["recambios originales","garantía oficial","mantenimiento"]
    };
    selected=[...new Set([...(special[id]||[]).filter(x=>chosen.includes(x)),...selected])];
  }
  if(twelfthBlock){
    const special={
      "e9bb54cb":["neumáticos","equilibrado de ruedas"],"5949ad36":["recambios originales","reparación de motor","diagnosis electrónica"],"7a6271a6":["recambios originales","diagnosis electrónica","garantía oficial"],"c0f29f87":["chapa y pintura","mecánica general"],"34c90aa4":["diagnosis electrónica","electricidad del automóvil","chapa y pintura"],"42844459":["caja de cambios","escape y catalizador"],"8b3bdf87":["electricidad del automóvil","diagnosis electrónica"],"0f9422ce":["vehículos industriales","asistencia en carretera","sistema de refrigeración"],"e549e01c":["chapa y pintura","lavado y detailing"],"e08bdeb4":["chapa y pintura","reparación de carrocería"],"434877a9":["cambios automáticos DSG","inyección diésel","chapa y pintura"],"61dc957e":["cambios automáticos DSG","caja de cambios","diagnosis electrónica"],"27224132":["chapa y pintura","reparación de carrocería"],"7ffc606b":["neumáticos","alineación de dirección"],"ff89efe6":["diagnosis electrónica","electricidad del automóvil"],"89299875":["vehículos 4x4","inyección diésel","vehículos clásicos"],"3f69f7c8":["turbo","inyección","diagnosis electrónica"],"f8809711":["chapa y pintura","reparación de carrocería"],"e7ce2e8e":["neumáticos","mecánica rápida"],"f81435c1":["inyección","diagnosis electrónica","restauración de vehículos"],"da46387a":["chapa y pintura","pulido y restauración de faros"],"f17403e0":["diagnosis electrónica","mecánica general"],"efdad603":["reparación de llantas","diagnosis electrónica","lavado y detailing"],"d11d9885":["vehículos industriales","lavado y detailing"],"a3c09465":["reparación de motor","correa de distribución"],"99b9acc7":["personalización","reparación de motor","diagnosis electrónica"],"86255a6f":["sistema de refrigeración","correa de distribución","diagnosis electrónica"],"9f5efdad":["frenos","mecánica general"],"ad9ccc7e":["vehículos industriales","centralitas y electrónica"]
    };
    selected=[...new Set([...(special[id]||[]).filter(x=>chosen.includes(x)),...selected])];
  }
  if(thirteenthBlock){
    const special={
      "ad9ccc7e":["vehículos industriales","centralitas y electrónica","electricidad del automóvil"],"11dd833c":["chapa y pintura","reparación de motor"],"2059379a":["chapa y pintura","caja de cambios","diagnosis electrónica"],"26ca7af9":["diagnosis electrónica","lavado y detailing"],"a5bf2a58":["neumáticos","alineación de dirección"],"572e4a68":["vehículos industriales","mantenimiento"],"9d5d85e9":["diagnosis electrónica","electricidad del automóvil"],"7b92e1f5":["inyección diésel","electricidad del automóvil"],"82e5f1c8":["chapa y pintura","diagnosis electrónica"],"9d07a9c4":["vehículos 4x4","aire acondicionado"],"b58bdea5":["inyección","mantenimiento"],"63c7fdd5":["recambios originales","chapa y pintura","garantía oficial"],"ebd28c9a":["neumáticos","alineación de dirección"],"47a12314":["inyección diésel","inyección de gasolina","motocicletas"],"96b1dbf3":["chapa y pintura","diagnosis electrónica"],"02e80bb8":["reparación de motor","caja de cambios","diagnosis electrónica"],"38eaa4be":["motocicletas","recambios"],"dabfd662":["chapa y pintura","vehículos industriales","autocaravanas"],"b0edaded":["neumáticos","suspensión y amortiguadores"],"ec62cf87":["neumáticos","alineación de dirección"],"eae455ab":["recambios originales","diagnosis electrónica","garantía oficial"],"0d169d3b":["neumáticos","alineación de dirección"],"e32dcb79":["chapa y pintura","reparación de carrocería"],"7118aae0":["chapa y pintura","diagnosis electrónica"],"3561d36d":["vehículos industriales","asistencia en carretera"],"749c7246":["chapa y pintura","diagnosis electrónica"],"4f3af70b":["chapa y pintura"],"0abefcf9":["recambios originales","garantía oficial","mantenimiento"],"ac9e9a12":["electricidad del automóvil","diagnosis electrónica"],"27cd59b9":["neumáticos","alineación de dirección"],"6ee15e47":["electricidad del automóvil","diagnosis electrónica"],"f3ff959c":["diagnosis electrónica","inyección diésel","chapa y pintura"],"fe13ac06":["asistencia en carretera","vehículos industriales"],"d4e38692":["vehículos híbridos y eléctricos","reparación de llantas","diagnosis electrónica"],"14cd5f0a":["motocicletas"],"6e043187":["electricidad del automóvil","diagnosis electrónica","neumáticos"],"335e0179":["chapa y pintura","inyección diésel"],"20abd0cb":["inyección diésel","chapa y pintura","diagnosis electrónica"],"36d1c6be":["diagnosis electrónica","mantenimiento"]
    };
    selected=[...new Set([...(special[id]||[]).filter(x=>chosen.includes(x)),...selected])];
  }
  let bulkTitleService="";
  if(bulkBlock){
    // Use only visible service labels; avoid assigning an unconfirmed speciality.
    const n=norm(name);
    let brand=[];
    if(/neumatic|pneumatic|tyre|wheel|euromaster|norauto|feu vert|first stop|confortauto|driver center|rodes/.test(n))brand=["neumáticos","alineación de dirección","equilibrado de ruedas"];
    else if(/chapa|pintura|xapa|carrocer|carroser/.test(n))brand=["chapa y pintura","reparación de carrocería","desabollado sin pintura"];
    else if(/diesel|inyeccion/.test(n))brand=["inyección diésel","inyección","diagnosis electrónica","turbo"];
    else if(/electric|electro|electron/.test(n))brand=["electricidad del automóvil","diagnosis electrónica","centralitas y electrónica"];
    else if(/truck|camion|industrial/.test(n))brand=["vehículos industriales","vehículos de asistencia"];
    else if(/moto(s|cicleta)?( |$)/.test(n))brand=["motocicletas"];
    else if(/grua|rescate/.test(n))brand=["asistencia en carretera"];
    else if(/luna|glass|cristal/.test(n))brand=["lunas y cristales"];
    else if(/radiador/.test(n))brand=["sistema de refrigeración","aire acondicionado"];
    else if(/cambio(s)?|gearbox/.test(n))brand=["cambios automáticos DSG","caja de cambios"];
    else if(/detailing|lavado/.test(n))brand=["lavado y detailing"];
    const grounded=brand.filter(x=>chosen.includes(x));
    const unusual=["cambios automáticos DSG","vehículos híbridos y eléctricos","vehículos industriales","inyección diésel","reprogramación de centralita","vehículos clásicos","sistemas ADAS","lunas y cristales","asistencia en carretera","desabollado sin pintura","reparación de llantas","reparación de motor","tapicería","instalación y mantenimiento de GLP","vehículos 4x4","electricidad del automóvil","chapa y pintura","diagnosis electrónica","motocicletas","autocaravanas"];
    const significant=unusual.filter(x=>chosen.includes(x));
    const dealer=chosen.includes("recambios originales")&&chosen.includes("garantía oficial");
    const serviceOrder=dealer?["recambios originales","mantenimiento","diagnosis electrónica"]:grounded.length?grounded:[...significant,"mecánica general","mantenimiento"];
    selected=[...new Set([...serviceOrder.filter(x=>chosen.includes(x)),...selected])];
    if(!dealer){
      const inName=grounded.find(x=>!(" "+norm(base)+" ").includes(" "+norm(x)+" "));
      const narrow=chosen.filter(x=>!["mecánica general","mantenimiento","revisión pre-ITV"].includes(x));
      bulkTitleService=inName||((narrow.length===1||narrow.length===2)?narrow.find(x=>!(" "+norm(base)+" ").includes(" "+norm(x)+" ")):undefined)||"";
    }
  }
  const titleDetail=contact&&hours?"teléfono y horario":contact?"teléfono y ubicación":hours?"horario y ubicación":"ubicación y servicios";
  const landmarks={"89a0785e":"El Osito","8af1ca0e":"Bonaire","8646ff72":"Portal Mediterráneo","5da9b345":"Vidanova Parc","f9c29d18":"Gran Turia"};
  const landmark=landmarks[id];
  const titleBase=landmark&&norm(schema.address.streetAddress).includes(norm(landmark))&&!norm(base).includes(norm(landmark))?`${base} (${landmark})`:base;
  const titleCandidates=[`${titleBase}: ${titleDetail} | TallerMap`,`${titleBase} | TallerMap`,`${base}: ${titleDetail} | TallerMap`,`${base} | TallerMap`,`${base}: ${titleDetail}`,base];
  let title=titleCandidates.find(t=>t.length>=30&&t.length<=65);
  if(id==="6042ebef"&&services.includes("servicio oficial nissan")){const t=base+" | Taller oficial Nissan | TallerMap";if(t.length<=65)title=t}
  if(id==="428562ed"&&services.includes("enganches remolque")){const t=base+": enganches de remolque | TallerMap";if(t.length<=65)title=t}
  // The earlier build contains individually optimized, query-specific titles.
  // Keep the valid ones; only replace titles with a confirmed new differentiator.
  const currentTitle=clean(dec(head.match(/<title\b[^>]*>([\s\S]*?)<\/title\s*>/i)?.[1]));
  if(secondBlock&&id==="e3032f21"&&services.includes("servicio oficial seat"))title=base+" | Taller oficial SEAT | TallerMap";
  if(secondBlock&&id==="9f8e1e48"&&norm(name).includes("jordi motors")&&norm(local)==="tavernes de la valldigna")title="MAN Jordi Motors en "+local+" | TallerMap";
  if(thirdBlock&&id==="a809a234")title=base+" | Venta de coches | TallerMap";
  if(thirdBlock&&id==="7b48ecc8")title="COBELSA Toyota en Castellón de la Plana | TallerMap";
  if(thirdBlock&&id==="2e5c6539"&&services.includes("chapa y pintura"))title="ITURBI: chapa y pintura en Valencia | TallerMap";
  if(thirdBlock&&id==="8adb159b"&&services.includes("vehiculos clasicos"))title="Morales Air Cooled: clásicos en Benicasim | TallerMap";
  if(thirdBlock&&id==="d4770166"&&services.includes("reprogramacion centralita"))title="Motormap Performance: reprogramación en Aldaia | TallerMap";
  if(thirdBlock&&id==="bc10d95b"&&services.includes("chapa y pintura"))title="J.J. Canet: chapa y pintura en Gandia | TallerMap";
  if(thirdBlock&&id==="cbf3d8f5"&&services.includes("chapa y pintura"))title="Colors Automoció: chapa y pintura en Jávea | TallerMap";
  if(thirdBlock&&id==="90c694ca"&&services.includes("sistema de refrigeracion"))title="Radiadores Pitarch en Gandia | TallerMap";
  if(fourthBlock&&id==="1aa76b78"&&services.includes("suspension y amortiguadores"))title="Autosuspensión Eduardo en Elche | Amortiguadores | TallerMap";
  if(fourthBlock&&id==="f908a351"&&services.includes("vinilos y rotulacion"))title="Top Vinilo: vinilos y rotulación en Beniparrell | TallerMap";
  if(fourthBlock&&id==="a897b560"&&services.includes("tapiceria"))title="Tot Tapisseria: tapicería en Beniparrell | TallerMap";
  if(fourthBlock&&id==="487e7640"&&services.includes("inyeccion"))title="Tecnodiesel Alcoi: inyección | TallerMap";
  if(fourthBlock&&id==="3166236f"&&services.includes("inyeccion diesel"))title="Autodiesel Valencia 2005: inyección diésel en Alaquàs | TallerMap";
  if(fourthBlock&&id==="48dc88b8"&&services.includes("neumaticos"))title="Neumáticos Diago Segarra en la Vall d'Uixó | TallerMap";
  if(fourthBlock&&id==="5b7ec0f1"&&services.includes("electromecanica"))title="Luisich TM: electromecánica en Segorbe | TallerMap";
  if(fourthBlock&&id==="470c94df"&&services.includes("chapa y pintura"))title="Tamo Motors: chapa y pintura en Aldaia | TallerMap";
  if(fourthBlock&&id==="20f1ba71"&&services.includes("recambios originales"))title="Tecnomovil Cheste - Citroën | TallerMap";
  if(fifthBlock&&id==="afd3606a"&&services.includes("vehiculos industriales"))title="PREMORAC en Dénia | Vehículos industriales | TallerMap";
  if(fifthBlock&&id==="d28e4eac"&&services.includes("vehiculos industriales"))title="Ford Trucks Talleres Ilicitana en Elche | TallerMap";
  if(fifthBlock&&id==="390ba849"&&services.includes("caja cambios automatica dsg"))title="Taller Vicasa: cambios automáticos DSG en Gandia | TallerMap";
  if(fifthBlock&&id==="b68c905b"&&services.includes("aire acondicionado"))title="Aznar Frío: aire acondicionado en Aldaia | TallerMap";
  if(fifthBlock&&id==="3c87fd70"&&services.includes("reparacion llantas"))title="Confortauto AUPLA: neumáticos en Castellón | TallerMap";
  if(fifthBlock&&id==="5f87e146")title="Talleres Thiviers en Jávea | TallerMap";
  if(fifthBlock&&id==="21fd1a15"&&services.includes("chapa y pintura"))title="Talleres Callejón Durán: chapa y pintura en Valencia | TallerMap";
  if(fifthBlock&&id==="7917fe21"&&services.includes("lavado y detailing"))title="Autolavado San Cristóbal en Ondara | Detailing | TallerMap";
  if(sixthBlock&&id==="4c46839e")title="Bosch Car Service Cortijo Sánchez en Orihuela | TallerMap";
  if(sixthBlock&&id==="52b5ca63"&&schema["@type"]==="AutoDealer")title="Motor La Marina: coches de ocasión en Benidorm | TallerMap";
  if(sixthBlock&&id==="4d7298d6"&&services.includes("grua y asistencia en carretera"))title="Grúas Sedi: asistencia en carretera en Benicarló | TallerMap";
  if(sixthBlock&&id==="8941a013"&&services.includes("electricidad del automovil"))title="Electro Coher: electricidad del automóvil en Silla | TallerMap";
  if(sixthBlock&&id==="83b57c2a"&&services.includes("vehiculos industriales"))title="Urban Trucks: vehículos industriales en Quart de Poblet";
  if(sixthBlock&&id==="1a5f0504"&&services.includes("neumaticos"))title="Agustín Casamayor Leal: neumáticos en Valencia | TallerMap";
  if(sixthBlock&&id==="c8f6c2c8"&&services.includes("instalacion accesorios"))title="Taller L&C Tuning: accesorios en Torrevieja | TallerMap";
  if(sixthBlock&&id==="f157b86d"&&services.includes("vehiculos industriales"))title="Andrés Zamora e Hijos en Puerto de Sagunto | TallerMap";
  if(seventhBlock&&id==="56b89e2f"&&services.includes("lunas y cristales"))title="Glassdrive: lunas y cristales en Ontinyent | TallerMap";
  if(seventhBlock&&id==="bd96d77c")title="Euromaster en Riba-roja de Túria | TallerMap";
  if(seventhBlock&&id==="dc11d368")title="Taller Piqueras en Banyeres de Mariola | TallerMap";
  if(seventhBlock&&id==="eb8c4151"&&services.includes("vehiculos industriales"))title="Ford Trucks Polar Cube: vehículos industriales en Museros";
  if(seventhBlock&&id==="ecaa570c"&&services.includes("servicio oficial ford"))title="Enrique Solae e Hijos: taller oficial Ford en Nules | TallerMap";
  if(seventhBlock&&id==="5201da41")title="Norauto Castellón La Salera | TallerMap";
  if(seventhBlock&&id==="8c3a8471"&&services.includes("sistemas adas y ayudas a la conduccion"))title="GTR Automoción: sistemas ADAS en Valencia | TallerMap";
  if(seventhBlock&&id==="277cc51b"&&services.includes("mecanica rapida"))title="Taller del Automóvil Plaza Mar 2: mecánica rápida en Alicante";
  if(seventhBlock&&id==="8870a48e"&&services.includes("vehiculos industriales"))title="Talleres Sermec Muria - Rebollida en la Pobla Tornesa | TallerMap";
  if(seventhBlock&&id==="851629c7"&&services.includes("alineacion y direccion"))title="Salcedo Neumáticos: alineación en Villena | TallerMap";
  if(eighthBlock&&id==="08a50ac2")title="Turbo Inyección Castalia en Castellón | Bosch Car Service";
  if(eighthBlock&&id==="63b8cc84"&&services.includes("sistema de refrigeracion"))title="Radiadores Reus: refrigeración en Valencia | TallerMap";
  if(eighthBlock&&id==="11ac5d14")title="Carrocerías Beser y Altava en Castellón | TallerMap";
  if(eighthBlock&&id==="13a12898"&&services.includes("inyeccion diesel"))title="Servi-Auto Diesel Oliva: inyección diésel en Gandia | TallerMap";
  if(eighthBlock&&id==="3b221895"&&services.includes("chapa y pintura"))title="Talleres Terol: chapa y pintura en Elche | TallerMap";
  if(eighthBlock&&id==="c713be68"&&services.includes("electricidad del automovil"))title="Camiontur: electricidad del automóvil en Llíria | TallerMap";
  if(eighthBlock&&id==="bb542fa3"&&services.includes("instalacion y mantenimiento glp"))title="Autos Febomar: GLP y enganches en Valencia | TallerMap";
  if(eighthBlock&&id==="539ef058"&&services.includes("grua y asistencia en carretera"))title="Autorrescate Virolla: grúas en Riba-roja de Túria | TallerMap";
  if(ninthBlock&&id==="230914ae")title="Taller Vara de Quart en Valencia | TallerMap";
  if(ninthBlock&&id==="17a38a1a"&&services.includes("vehiculos industriales"))title="Erjoma: vehículos industriales en Castellón | TallerMap";
  if(ninthBlock&&id==="7675fcde"&&services.includes("vinilos y rotulacion"))title="Taller Fonollosa: vinilos y rotulación en Vinaròs | TallerMap";
  if(ninthBlock&&id==="f517ad9d"&&services.includes("inyeccion diesel"))title="Talleres Herlic: inyección diésel en Beniarbeig | TallerMap";
  if(ninthBlock&&id==="90e08c1f"&&services.includes("mecanica rapida"))title="Talleres Merauto: mecánica rápida en Elda | TallerMap";
  if(ninthBlock&&id==="f77de684"&&services.includes("chapa y pintura"))title="Tecnixapa Alcoi: chapa y pintura | TallerMap";
  if(ninthBlock&&id==="84501a1d"&&services.includes("recambios originales"))title="Visauto Mercedes-Benz Gandia | Taller y recambios | TallerMap";
  const replaceTitle=new Set(["f9c29d18","6042ebef","428562ed","71d7600b","d039b88b","bcba5d33","e8cdc37e","e3032f21","9f8e1e48","7ac1054e","8fe28d11","8a26b913","54fe56e4","5a163e9b","a809a234","7b48ecc8","2e5c6539","8adb159b","d4770166","bc10d95b","cbf3d8f5","90c694ca","f2d429dd","abff8a31","a612318b","c0884625","d1fb37a2","1019c3ba","cca38b5d","01b0db08","134e78f4","cc6ce6a7","e1118501","36d77153","20f1ba71","318de8be","487e7640","a725c05c","fa676126","48dc88b8","6a27f2f3","bb6ebc39","6be36f85","24148aaa","77cde59d","1aa76b78","f908a351","a897b560","3166236f","5b7ec0f1","470c94df","afd3606a","121d8c72","d28e4eac","87c60734","8d84988d","378cd4cd","390ba849","b5482ca2","2352bcc3","7917fe21","5a46d3ec","65a09b03","101de919","2a008c71","b68c905b","0e84c352","8048e4c3","e331d159","3c87fd70","5f87e146","874d229c","21fd1a15","a98e9cc2","f157b86d","0bbd53b4","6ca4876b","3eaa8af0","2289bc2a","ec4985b6","398b76fd","6de40968","8941a013","dbde3ba7","821a1110","f9d646ec","52b5ca63","4d7298d6","4c46839e","83b57c2a","868f9e53","b0f64e28","cd17500a","1fd0fa66","461a9fb1","1a5f0504","c8f6c2c8","31f2034c","56b89e2f","8baa6814","bd96d77c","2e048a0f","6d1f3887","dc11d368","eb8c4151","ecaa570c","b9d69dd5","5201da41","92a8a79f","277cc51b","8870a48e","8c3a8471","afcb6728","0e034f7f","59fe40f5","851629c7","4652e1c8","f9b4f26e","8989fa98","08a50ac2","2e85b91e","63b8cc84","b7fb35ac","1afa368a","023c7b55","10f91d43","11ac5d14","13a12898","1e0746db","3b221895","6efded1f","c713be68","0a3e46d8","bb542fa3","58127548","a4434508","d42e9dec","6d750a3a","539ef058","6c56511f","e9171624","230914ae","5c4b46ac","02d26112","17a38a1a","66b920a2","c45df731","2aea43bf","7675fcde","84501a1d","b5140cc6","d3cb781c","f77de684","023da9e5","144d4fe7","90e08c1f","b85b7f37","e89c191e","0d6fc3ce","f517ad9d","021a682f","3dc092d3","10640aab","7095732c","cf51a63d","e2478cf0","fc9a3a15","ff2cafed","7163e39b"]);
  if(recentBlock){
    const distinctive=selected.find(x=>!/^(mecánica general|mantenimiento|cambio de aceite y filtros)$/.test(x)&&!(" "+norm(base)+" ").includes(" "+norm(x)+" "));
    const custom=distinctive?`${base}: ${distinctive} | TallerMap`:"";
    const cleanTitle=`${base} | TallerMap`;
    if(custom.length>=30&&custom.length<=65)title=custom;
    else if(cleanTitle.length>=30&&cleanTitle.length<=65)title=cleanTitle;
    else if(currentTitle.length>=30&&currentTitle.length<=65)title=currentTitle;
    if(id==="37e73fbd")title="Servidiésel Castellón en Alquerías del Niño Perdido | TallerMap";
    if(id==="0b7121c6"&&services.includes("chapa y pintura"))title="Taller Gómez: chapa y pintura en Carlet | TallerMap";
  }
  if(eleventhBlock){
    const customTitles={
      "b5cd83b9":"TallerXXI Juan Vicente Bataller en Xàtiva | TallerMap",
      "3eb11b96":"Confortauto Neumáticos Soledad en Riba-roja de Túria | TallerMap",
      "825fd7a6":"Talleres Benicalap: chapa y pintura en Valencia | TallerMap",
      "ca3c6fab":"RVA Automoción: cambios automáticos DSG en Elda | TallerMap",
      "5a4dbd6c":"Recauchutados Durá: neumáticos en Santa Pola | TallerMap",
      "67e47b7b":"La Cotxera Classic Garage: clásicos en Torrent | TallerMap",
      "2ed78a5d":"Tallers Damart: electricidad del automóvil en Beniparrell",
      "9ca4ffa5":"Talleres Gracia: electricidad del automóvil en Valencia","6999aeb4":"Don Gearbox: cajas de cambios en Llíria | TallerMap"
    };
    const required={"825fd7a6":"chapa y pintura","ca3c6fab":"caja cambios automatica dsg","5a4dbd6c":"neumaticos","67e47b7b":"vehiculos clasicos","2ed78a5d":"electricidad del automovil","9ca4ffa5":"electricidad del automovil","6999aeb4":"caja de cambios"};
    const custom=customTitles[id]; if(custom&&custom.length<=65&&(!required[id]||services.includes(required[id])))title=custom;
  }
  if(twelfthBlock){
    const customTitles={
      "5949ad36":["Renault Talleres Quart en Quart de Poblet | TallerMap","recambios originales"],
      "7a6271a6":["Renault Ginestar Gandia: taller y recambios | TallerMap","recambios originales"],
      "0f9422ce":["Renault Trucks Olgan: vehículos industriales en Palma de Gandía","vehiculos industriales"],
      "8b3bdf87":["Elenovel: electricidad del automóvil en Novelda | TallerMap","electricidad del automovil"],
      "c0f29f87":["Zona Tecnicar: chapa y pintura en Elche | TallerMap","chapa y pintura"],
      "e08bdeb4":["Xapa i Pintura Andrés Sabater en Oliva | TallerMap","chapa y pintura"],
      "61dc957e":["Automar Gandia: cambios automáticos DSG | TallerMap","caja cambios automatica dsg"],
      "f8809711":["Eurochapa Mediterráneo: chapa y pintura en Torrevieja","chapa y pintura"],
      "89299875":["Talleres López Bosch: vehículos 4x4 en Puçol | TallerMap","vehiculos 4x4"],
      "f17403e0":["Taller Sorribes: diagnosis electrónica en la Vall d'Uixó","diagnosis electronica"],
      "ad9ccc7e":["The B Trucks: vehículos industriales en Cabanes | TallerMap","vehiculos industriales"]
    };
    const custom=customTitles[id]; if(custom&&custom[0].length<=65&&services.includes(custom[1]))title=custom[0];
  }
  if(thirteenthBlock){
    const customTitles={
      "ad9ccc7e":["The B Trucks: vehículos industriales en Cabanes | TallerMap","vehiculos industriales"],
      "a5bf2a58":["Feu Vert Castellón Ciudad del Transporte | TallerMap","neumaticos"],
      "9d5d85e9":["Marcos Automoción Land Rover en Sant Joan d'Alacant | TallerMap","diagnosis electronica"],
      "7b92e1f5":["Talleres Copi Motor: inyección diésel en Paiporta | TallerMap","inyeccion diesel"],
      "dabfd662":["Carrocerías M. Lluch: chapa y pintura en Massamagrell","chapa y pintura"],
      "b0edaded":["Euromaster Sagunto Neumáticos Miguel e Hijos | TallerMap","neumaticos"],
      "eae455ab":["Jorro Import Škoda Gandia | Taller y recambios | TallerMap","recambios originales"],
      "3561d36d":["Talleres Emilio: vehículos industriales en Villena | TallerMap","vehiculos industriales"],
      "0abefcf9":["Volvo Vedat Castellón | Taller y recambios | TallerMap","recambios originales"],
      "f3ff959c":["Bosch Car Service Automoción Autal & ACN en Alzira | TallerMap","diagnosis electronica"],
      "fe13ac06":["Talleres y Grúas José María en Castellón | Bosch Car Service","grua y asistencia en carretera"],
      "14cd5f0a":["Motos Seguí Yamaha Dénia | Taller de motos | TallerMap","motocicletas"],
      "335e0179":["Xúquer Auto: chapa y pintura en Cullera | TallerMap","chapa y pintura"]
    };
    const custom=customTitles[id]; if(custom&&custom[0].length<=65&&services.includes(custom[1]))title=custom[0];
  }
  if(bulkBlock){
    const cleanTitle=`${base} | TallerMap`;
    const detailTitle=bulkTitleService?`${base}: ${bulkTitleService} | TallerMap`:"";
    if(detailTitle.length>=30&&detailTitle.length<=65)title=detailTitle;
    else if(cleanTitle.length>=30&&cleanTitle.length<=65)title=cleanTitle;
    else if(cleanTitle.length<30){
      const extended=services.includes("mecanica general")?`${base}: taller mecánico | TallerMap`:`${base}: ${titleDetail} | TallerMap`;
      if(extended.length>=30&&extended.length<=65)title=extended;
    }else if(currentTitle.length>=30&&currentTitle.length<=65)title=currentTitle;
  }
  if(bulkBlock&&id==="4c7cf2a6")title="Confortauto Poeta Miguel Hernández, Elche | TallerMap";
  if(bulkBlock&&id==="48b59c63")title="Antonio Murcia Eurotalleres en Benejúzar | TallerMap";
  if(production&&!recentBlock&&!replaceTitle.has(id)&&currentTitle.length>=30&&currentTitle.length<=65)title=currentTitle;

  if(!title)throw Error(id+": cannot form intact title");
  const street=clean(schema.address.streetAddress).replace(/[.,;]+$/,"");
  const cta=`Consulta ${[contact?"teléfono":null,hours?"horario":null,"cómo llegar"].filter(Boolean).join(", ").replace(/, ([^,]+)$/," y $1")}.`;
  const cap=s=>s.charAt(0).toUpperCase()+s.slice(1);
  const format=a=>a.length===1?a[0]:a.slice(0,-1).join(", ")+" y "+a.at(-1);
  const facts=n=>n?`Servicios: ${selected.slice(0,n).join(", ")}. `:"";
  let desc;
  // Try descriptive service snippets and the public address; never cut a sentence mid-word.
  for(let n=Math.min(3,selected.length);n>=0&&!desc;n--){const d=`${base}${street?", "+street:""}. ${facts(n)}${cta}`;if(d.length<=165&&d.length>=70&&n>0)desc=d}
  if(!desc){for(let n=Math.min(3,selected.length);n>=0&&!desc;n--){const d=`${base}. ${facts(n)}${cta}`;if(d.length<=165&&d.length>=70)desc=d}}
  if(thirdBlock&&id==="a809a234"&&schema["@type"]==="AutoDealer")desc=`${base}, Avenida Teular, s/n. Venta de vehículos nuevos y de ocasión. ${cta}`;
  if(!desc)throw Error(id+": cannot form complete description");
  // Preserve the five previously tailored high-priority commercial-centre/location snippets;
  // their local place names were checked against this workshop's published address.
  const preservedDescriptions=new Set(["89a0785e","8af1ca0e","8646ff72","8efce4f1","5da9b345"]);
  const currentMeta=[...head.matchAll(/<meta\b[^>]*>/gi)].map(m=>m[0]).find(m=>attr(m,"name").toLowerCase()==="description");
  const currentDesc=clean(attr(currentMeta??"","content"));
  if(production&&preservedDescriptions.has(id)&&currentDesc.length>=70&&currentDesc.length<=165&&(hours||!/\bhorario\b/i.test(currentDesc)))desc=currentDesc;

  const sdDescription=`${base}.${selected.length?" Servicios: "+selected.slice(0,4).join(", ")+".":""}`;
  // Keep the business identity, address, telephone, services and hours intact.
  let t=0,d=0;
  let updated=head.replace(/<title\b[^>]*>[\s\S]*?<\/title\s*>/gi,()=>{t++;return `<title>${esc(title)}</title>`});
  updated=updated.replace(/<meta\b[^>]*>/gi,m=>{if(attr(m,"name").toLowerCase()==="description"){d++;return `<meta name="description" content="${esc(desc)}">`}const p=attr(m,"property").toLowerCase();if(p==="og:title"||p==="og:description")return `<meta property="${p}" content="${esc(p==="og:title"?title:desc)}">`;return m});
  if(t!==1||d!==1)throw Error(id+": duplicate or missing title/description");
  schema.description=sdDescription;
  updated=updated.replace(script,()=>opening+JSON.stringify(schema).replace(/</g,"\\u003c")+"</script>");
  return {html:html.replace(head,()=>updated),title,desc,canonical,schemaDescription:sdDescription,contact,hours,services:selected};
}

const dir=path.join(process.cwd(),'talleres');
if(!fs.existsSync(dir))throw new Error('No existe /talleres');
const dirs=fs.readdirSync(dir,{withFileTypes:true}).filter(x=>x.isDirectory());
const production=process.argv.includes('--production');
let scanned=0,changed=0,skipped=0;
for(const id of priorityIds){
  const matches=dirs.filter(x=>x.name.endsWith('-'+id));
  if(matches.length!==1){console.warn('SEO prioritario: omitida '+id+' (ficha no disponible o ambigua)');skipped++;continue;}
  const file=path.join(dir,matches[0].name,'index.html');
  if(!fs.existsSync(file)){console.warn('SEO prioritario: omitida '+id+' (sin HTML)');skipped++;continue;}
  try{
    const html=fs.readFileSync(file,'utf8');const optimized=optimizeWorkshop(html,id,production);
    if(optimizeWorkshop(optimized.html,id,production).html!==optimized.html)throw new Error('transformación no idempotente');
    if(html.match(/<body\\b[\\s\\S]*/i)?.[0]!==optimized.html.match(/<body\\b[\\s\\S]*/i)?.[0])throw new Error('cuerpo HTML alterado');
    scanned++;if(html!==optimized.html){fs.writeFileSync(file,optimized.html,'utf8');changed++;}
  }catch(e){console.warn('SEO prioritario: omitida '+id+' ('+e.message+')');skipped++;}
}
console.log('SEO_PRIORITARIAS_REVISADAS='+scanned+' ACTUALIZADAS='+changed+' OMITIDAS='+skipped);
if(process.argv.includes('--strict')&&skipped)process.exitCode=1;
