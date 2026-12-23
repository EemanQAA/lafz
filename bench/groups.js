// Each row is one Urdu word and ways people commonly spell it. Written by hand
// for this project, so treat it as a small sanity check and not a corpus.
// Near-misses (dil/dal, gana/ghana, kam/kaam-like pairs) are included on purpose.
export const groups = `
kya kia kiya kyaa
nahi nahin nhi nahee nahien
hai hay hae
mein main mai mei
acha achha accha achaa
theek thik teek theak
shukriya shukria shukreya shukriyah
mohabbat muhabbat mohabat muhabat
zindagi zindagee zindgi zindagy
dost dosst doost
khana khaana khanaa
pani paani panee paanee
doodh dudh doodhh dood
cheeni chini cheenee
chawal chaawal chawwal chaval
roti rotee rotii
sabzi sabzee subzi
gosht goosht ghosht
kitab kitaab ketab
qalam kalam qalaam
ustad ustaad ustaadh
bachay bache bachey
larka ladka larkaa
larki ladki larkee
bhai bhaii bhaee
behan behen behn bahan
waqt wakt vaqt waqat
wajah waja vajah
zaroorat zarurat zaroorut
mushkil muskil mushkill
asaan aasan asan aasaan
khush khosh khushh
gussa ghussa gusa
pyar piyar pyaar piar
dil dill
dal daal
gana gaana gaanaa
ghar ghr gharr
sarak sadak sarrak
gari gaari gaadi gadi
bazar bazaar baazar
dukan dukaan dokan dukkan
qeemat keemat qimat kimat
sasta sastaa susta
mehnga mehanga mahnga mehenga
bijli bijlee bijlii
barish baarish barsh
garmi garmee garmii
sardi sardee serdi
mausam mosam mawsam
subah subha subh
shaam sham shaamm
raat rat raatt
kal kall
aaj aj aaaj
abhi abhee abi
phir fir phirr
jaldi jaldee jldi
intezar intizar intezaar intazar
koshish koshesh kosis
madad maddad madat
jawab jawaab javab
sawal sawaal savaal suwal
imtihan imtehan imtihaan
taleem talim taaleem
sehat sehhat sihat
dawai dawaai dawayi
hospital haspatal aspatal
khuda khudaa khoda
bohat bahut bohot buhat
thora thoda thoraa
ziada zyada ziyada zyaada
chota chhota choota
bara bada baraa
`
  .trim()
  .split("\n")
  .map((row) => row.split(" "));
