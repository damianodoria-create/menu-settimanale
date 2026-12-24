// Alimenti: [nome, quantità del piano, unità, kcal, proteine, carboidrati, grassi] (valori stimati per la porzione intera)
const F = {
 pastaInt:['pasta integrale',150,'g',510,20,99,4],
 riso:['riso',150,'g',525,11,117,1],
 pane:['pane',200,'g',540,17,112,2],
 patate:['patate',600,'g',480,12,108,1],
 gnocchi:['gnocchi freschi di patate',300,'g',480,12,105,2],
 polenta:['polenta',150,'g',525,13,116,3],
 pastaFresca:['pasta fresca (trofie, tagliatelle ecc.)',250,'g',675,28,130,6],
 trofie:['trofie fresche Esselunga',200,'g',540,18,110,3],
 grana:['grana',10,'g',40,3,0,3],
 pollo:['petto di pollo o tacchino senza pelle',200,'g',210,46,0,2],
 legSecchi:['legumi secchi',80,'g',256,18,38,2],
 legScatola:['legumi in scatola',240,'g',240,17,34,2],
 uova:['uova',2,'uova',130,12,1,9],
 merluzzo:['merluzzo',300,'g',225,51,0,2],
 nasello:['nasello',300,'g',225,51,0,2],
 tonno:['tonno al naturale (scatolette da 56 g)',3,'scatolette',180,42,0,1],
 vitello:['vitello macinato, hamburger o fettina',200,'g',220,41,0,6],
 scottona:['carne di scottona',150,'g',270,30,0,17],
 lonza:['lonza di suino',150,'g',210,33,0,8],
 fiocchi:['fiocchi di latte magro',200,'g',150,24,6,3],
 primosale:['primosale',100,'g',230,15,2,18],
 ricotta:['ricotta di vacca (1 vasetto)',100,'g',150,9,4,11],
 gorgonzola:['gorgonzola',50,'g',165,10,1,14],
 mozzarella:['mozzarella light tipo «La Leggera» Santa Lucia',125,'g',206,24,2,11],
 stracchino:['stracchino',60,'g',180,11,0,15],
 verdure:['verdure (almeno)',200,'g',50,5,6,1],
 olio:['olio extravergine di oliva',2,'cucchiai',180,0,0,20],
 pesto:['pesto verde',40,'g',192,2,2,19],
 burro:['burro',20,'g',152,0,0,17],
 bevRiso:['bevanda al riso',250,'g',125,0,25,3],
 gocciole:['gocciole Pavesi',4,'biscotti',190,3,27,8],
 frutta:['frutta fresca',150,'g',75,1,17,0],
 yogurt:['yogurt greco 0% bianco',200,'g',110,20,8,0],
 miele:['miele',1,'cucchiaino',21,0,6,0],
 secca:['frutta secca non salata',30,'g',185,5,4,16],
 cioccolato:['cioccolato',20,'g',110,1,11,7],
 paneInt:['pane integrale',50,'g',120,4,24,1],
 pCotto:['prosciutto sgrassato',50,'g',65,11,1,2],
 pCrudo:['prosciutto crudo sgrassato',50,'g',75,13,0,3],
 crackers:['crackers preferiti (1 pacchetto)',30,'g',130,3,21,4],
 crackersInt:['crackers integrali (1 pacchetto)',30,'g',125,3,19,4],
 pastaLeg:['pasta di farina di legumi',125,'g',425,30,56,3]
};
const PRIMO=['pastaInt','riso','pane','patate','gnocchi','polenta','pastaFresca','trofie'];
const COND=['olio','pesto','burro'];
const I=(id,cat,opts)=>({id,cat,opts:[].concat(opts)});
const primo=()=>I('primo','Primo piatto',PRIMO);
const contorno=()=>[I('verd','Contorno','verdure'),I('cond','Condimento',COND)];
const fr=()=>I('frutta','Frutta','frutta');
const colRiso=()=>[I('bev','Bevanda',['bevRiso']),I('bisc','Biscotti','gocciole'),fr()];
const colYog=()=>[I('yog','Yogurt','yogurt'),I('miele','Miele','miele'),fr(),I('secca','Frutta secca','secca')];
const M=(id,time,name,items,note)=>({id,time,name,items,note});
const pranzo=(sec)=>M('pranzo','12:00','Pranzo',[primo(),I('grana','Sul primo','grana'),I('sec','Secondo piatto',sec),...contorno()]);
const cena=(sec,note)=>M('cena','19:00','Cena',[primo(),I('sec','Secondo piatto',sec),...contorno()],note);
const merSecca=()=>M('merenda','16:00','Merenda',[fr(),I('secca','Frutta secca','secca')]);
const merCrack=()=>M('merenda','16:00','Merenda',[fr(),I('crack','Crackers','crackersInt')]);
const spunt=(...x)=>M('spuntino','10:00','Spuntino di metà mattina',[fr(),...x]);
const col=(items,note)=>M('colazione','07:00','Colazione',items,note);
const YN='Mettere tutto all\'interno dello yogurt.';
const LN='Da preferire i legumi secchi. Se qualche volta si vuole sostituire il primo e secondo con la sola pasta di farina di legumi, usarne 125 g alla quale poi aggiungere condimento e verdure.';
const lunmer=[col(colRiso()),spunt(),pranzo('pollo'),merSecca(),cena(['legSecchi','legScatola'],LN)];
const margio=[col(colYog(),YN),spunt(I('cioc','Cioccolato','cioccolato')),pranzo('uova'),merCrack(),cena(['merluzzo','nasello','tonno'])];
const ven=[col([I('paneI','Pane','paneInt'),I('pros','Affettato',['pCotto','pCrudo']),fr(),I('cioc','Cioccolato','cioccolato')]),
 spunt(I('crack','Crackers','crackers')),pranzo(['vitello','scottona','lonza']),merSecca(),cena(['legSecchi','legScatola'],LN)];
const sab=[col(colYog(),YN),spunt(I('cioc','Cioccolato','cioccolato')),pranzo('pollo'),merCrack(),cena('pollo')];
const dom=[col(colRiso()),spunt(),pranzo('pollo'),merSecca(),cena(['fiocchi','primosale','ricotta','gorgonzola','mozzarella','stracchino'],'Grana grattugiato sul primo piatto, tutti gli altri formaggi grassi possono essere consumati nella porzione di 60 g.')];
const DAYS=[['Lun',lunmer],['Mar',margio],['Mer',lunmer],['Gio',margio],['Ven',ven],['Sab',sab],['Dom',dom]];
const FULL=['Lunedì','Martedì','Mercoledì','Giovedì','Venerdì','Sabato','Domenica'];
const VARIETA={verd:['zucchine','cavolfiori','broccoli','spinaci','cavoletti di Bruxelles'],secca:['noci','mandorle','anacardi','nocciole','mix di semi'],frutta:['mela','pera','banana','arancia','kiwi','fragole'],leg:['ceci','lenticchie','fagioli','piselli']};
