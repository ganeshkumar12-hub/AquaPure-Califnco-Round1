import React,{useEffect,useMemo,useState} from 'react';
import {Alert,ActivityIndicator,Dimensions,Image,KeyboardAvoidingView,Modal,Platform,Pressable,SafeAreaView,ScrollView,StyleSheet,Text,TextInput,View} from 'react-native';
import {StatusBar} from 'expo-status-bar';
import {WebView} from 'react-native-webview';
import {createUserWithEmailAndPassword,onAuthStateChanged,signInWithEmailAndPassword,signOut} from 'firebase/auth';
import {addDoc,collection,doc,onSnapshot,query,serverTimestamp,setDoc,updateDoc,where} from 'firebase/firestore';
import {auth,db,configured,apiBase} from './src/firebase';
import {orderApi,razorHtml} from './src/payments';
import {mapHtml} from './src/map';
import {enablePush} from './src/notifications';
import catalog from './src/catalog.json';

const atlas=require('./assets/catalog-atlas.png');
const categories=['All','Purifiers','Dispensers','Pumps','Filters','Spares'];
const money=p=>'₹'+(Number(p||0)/100).toLocaleString('en-IN',{maximumFractionDigits:2});
const when=x=>x?.toDate?.()?.toLocaleString('en-IN')||'Just now';
const light={bg:'#F4F7F8',paper:'#FFFFFF',ink:'#102A32',muted:'#526B73',accent:'#087D89',accent2:'#E1F4F2',line:'#DAE6E9',danger:'#A62640',warm:'#F6E9C9'};
const dark={bg:'#0E2027',paper:'#172E38',ink:'#F4FAFB',muted:'#B4CBD0',accent:'#46CFCE',accent2:'#24454B',line:'#35525B',danger:'#FF9BAA',warm:'#4E4330'};
const tabs=[['Shop','◈'],['Cart','▤'],['Orders','▧'],['Service','✧'],['Profile','◉']];
function ProductImage({index,size=140,radius=12}){
  const i=Math.max(0,Math.min(11,index||0));
  return <View style={{width:size,height:size,overflow:'hidden',borderRadius:radius,backgroundColor:'#e5edf6'}}><Image source={atlas} resizeMode="stretch" style={{width:size*4,height:size*3,position:'absolute',left:-(i%4)*size,top:-Math.floor(i/4)*size}}/></View>;
}
function Button({children,onPress,theme,secondary=false,disabled=false,style}){
  return <Pressable accessibilityRole="button" disabled={disabled} onPress={onPress} style={[{backgroundColor:secondary?theme.accent2:theme.accent,paddingVertical:13,paddingHorizontal:17,borderRadius:12,alignItems:'center',opacity:disabled?.5:1},style]}><Text style={{fontWeight:'800',fontSize:14,color:secondary?theme.ink:(theme===dark?'#102A32':'white')}}>{children}</Text></Pressable>;
}
function Field({theme,label,...props}){
  return <View style={{gap:6,marginBottom:12}}><Text style={{fontWeight:'700',color:theme.ink,fontSize:13}}>{label}</Text><TextInput {...props} placeholderTextColor={theme.muted} style={[{backgroundColor:theme.paper,color:theme.ink,borderColor:theme.line,borderWidth:1,borderRadius:12,padding:13,fontSize:15},props.multiline?{minHeight:90,textAlignVertical:'top'}:{}]}/></View>;
}
function Card({children,theme,style}){return <View style={[{backgroundColor:theme.paper,borderRadius:18,borderColor:theme.line,borderWidth:1,padding:15},style]}>{children}</View>}
function Caption({children,theme,style}){return <Text style={[{color:theme.muted,fontSize:13,lineHeight:19},style]}>{children}</Text>}
function Heading({children,theme,style}){return <Text style={[{color:theme.ink,fontSize:22,fontWeight:'900',letterSpacing:-.6},style]}>{children}</Text>}
function Empty({theme,title,message}){return <Card theme={theme} style={{padding:25,alignItems:'center',gap:8}}><Text style={{fontSize:32,color:theme.accent}}>◇</Text><Heading theme={theme}>{title}</Heading><Caption theme={theme} style={{textAlign:'center'}}>{message}</Caption></Card>}

export default function App(){
  const [isDark,setDark]=useState(false),theme=isDark?dark:light;
  const [account,setAccount]=useState(null),[profile,setProfile]=useState(null),[checking,setChecking]=useState(configured),[profileError,setProfileError]=useState('');
  const [mode,setMode]=useState('signin'),[role,setRole]=useState('Customer'),[name,setName]=useState(''),[email,setEmail]=useState(''),[password,setPassword]=useState(''),[phone,setPhone]=useState(''),[company,setCompany]=useState('');
  const [busy,setBusy]=useState(false),[tab,setTab]=useState('Shop'),[category,setCategory]=useState('All'),[search,setSearch]=useState(''),[products,setProducts]=useState(catalog),[catalogReady,setCatalogReady]=useState(false),[catalogError,setCatalogError]=useState('');
  const [cart,setCart]=useState({}),[selected,setSelected]=useState(null),[zoom,setZoom]=useState(null),[orders,setOrders]=useState([]),[requests,setRequests]=useState([]),[orderError,setOrderError]=useState('');
  const [checkout,setCheckout]=useState(false),[address,setAddress]=useState({line:'',city:'',pincode:'',phone:'',lat:null,lng:null}),[mapOpen,setMapOpen]=useState(false),[mapPoint,setMapPoint]=useState(null),[mapOrigin,setMapOrigin]=useState(null);
  const [paymentSession,setPaymentSession]=useState(null),[proof,setProof]=useState(null),[paymentMessage,setPaymentMessage]=useState(''),[success,setSuccess]=useState(null);
  const [service,setService]=useState({type:'Installation',address:'',date:'',notes:''}),[profileEdit,setProfileEdit]=useState(null),[preview,setPreview]=useState(false);
  const dealer=profile?.role==='Dealer',approved=!dealer||profile?.dealerStatus==='approved',displayName=profile?.name||'Guest',min=dealer?5:1;
  useEffect(()=>{
    if(!configured)return;
    return onAuthStateChanged(auth,user=>{
      setAccount(user);setProfile(null);setProfileError('');setChecking(!!user);setCart({});setSelected(null);setCheckout(false);setOrders([]);setRequests([]);setTab('Shop');
    });
  },[]);
  useEffect(()=>{
    if(!account)return;
    return onSnapshot(doc(db,'users',account.uid),snap=>{
      if(snap.exists()){setProfile(snap.data());setChecking(false);setProfileError('');setAddress(a=>({...a,phone:a.phone||snap.data().phone||''}));}
      else{setProfileError('Your account has no profile yet. If you are registering, wait a moment.');setChecking(false);}
    },e=>{setProfileError(e.message);setChecking(false);});
  },[account]);
  useEffect(()=>{
    if(!account||!profile)return;
    const unsub=onSnapshot(collection(db,'products'),s=>{setProducts(s.docs.map(d=>({id:d.id,...d.data()})).filter(p=>p.active).sort((a,b)=>a.id.localeCompare(b.id)));setCatalogReady(true);setCatalogError('');},e=>setCatalogError(e.message));
    const ownOrders=onSnapshot(query(collection(db,'orders'),where('userId','==',account.uid)),s=>setOrders(s.docs.map(d=>({id:d.id,...d.data()})).sort((a,b)=>(b.createdAt?.seconds||0)-(a.createdAt?.seconds||0))),e=>setOrderError(e.message));
    const ownRequests=onSnapshot(query(collection(db,'serviceRequests'),where('userId','==',account.uid)),s=>setRequests(s.docs.map(d=>({id:d.id,...d.data()}))),e=>setOrderError(e.message));
    return ()=>{unsub();ownOrders();ownRequests();};
  },[account?.uid,profile?.role]);
  const live=!!account&&!!profile&&!preview;
  const list=useMemo(()=>products.filter(p=>(category==='All'||p.category===category)&&p.name.toLowerCase().includes(search.toLowerCase())),[products,category,search]);
  const cartLines=Object.entries(cart).map(([id,quantity])=>({product:products.find(p=>p.id===id),quantity})).filter(x=>x.product);
  const price=p=>dealer&&approved?p.wholesalePricePaisa:p.pricePaisa;
  const count=cartLines.reduce((sum,x)=>sum+x.quantity,0),total=cartLines.reduce((sum,x)=>sum+price(x.product)*x.quantity,0);
  const notify=(title,e)=>Alert.alert(title,e?.message||String(e));
  const add=(p,inc=min)=>{if(dealer&&!approved){Alert.alert('Dealer approval pending','An administrator must approve your dealer account first.');return;}setCart(c=>({...c,[p.id]:Math.min(100,(c[p.id]||0)+inc)}));};
  const changeQty=(id,delta)=>setCart(c=>{const copy={...c},next=(copy[id]||0)+delta;if(next<min)delete copy[id];else copy[id]=Math.min(next,100);return copy;});
  async function submitAuth(){
    if(!email.trim()||password.length<6){Alert.alert('Check your details','Enter your email and at least 6 password characters.');return;}
    if(mode==='signup'&&(!name.trim()||!phone.trim()||(role==='Dealer'&&!company.trim()))){Alert.alert('Complete details','Enter name, phone, and company for a dealer account.');return;}
    setBusy(true);
    try{
      if(mode==='signin')await signInWithEmailAndPassword(auth,email.trim(),password);
      else{
        const result=await createUserWithEmailAndPassword(auth,email.trim(),password);
        await setDoc(doc(db,'users',result.user.uid),{uid:result.user.uid,name:name.trim(),email:result.user.email,phone:phone.trim(),role,dealerStatus:role==='Dealer'?'pending':'not_applicable',company:role==='Dealer'?company.trim():'',createdAt:serverTimestamp()});
      }
    }catch(e){notify('Authentication error',e);}
    finally{setBusy(false);}
  }
  async function beginPayment(method){
    if(!live){Alert.alert('Preview only','Configure your Firebase project and sign in to place a real order.');return;}
    if(!catalogReady||!cartLines.length){Alert.alert('Cart unavailable','Wait for the live catalog and add items.');return;}
    if(!address.line||!address.city||!/^\d{6}$/.test(address.pincode)||!address.phone){Alert.alert('Delivery information','Enter your full address, city, PIN and phone.');return;}
    setBusy(true);setPaymentMessage('');setProof(null);
    try{
      const response=await orderApi({action:'create',method,address,items:cartLines.map(x=>({productId:x.product.id,quantity:x.quantity}))});
      if(method==='cod')complete(response);
      else setPaymentSession(response);
    }catch(e){notify('Checkout error',e);}
    finally{setBusy(false);}
  }
  function complete(response){setSuccess(response);setPaymentSession(null);setProof(null);setCart({});setCheckout(false);setTab('Orders');}
  async function verifyPayment(p){
    const s=paymentSession;if(!s)return;
    setProof(p);setBusy(true);setPaymentMessage('Verifying captured payment with server…');
    try{const result=await orderApi({action:'verify',orderId:s.orderId,razorpayOrderId:p.razorpay_order_id,razorpayPaymentId:p.razorpay_payment_id,razorpaySignature:p.razorpay_signature});complete(result);}
    catch(e){setPaymentMessage(e.message);}
    finally{setBusy(false);}
  }
  function paymentEvent(e){
    let msg;try{msg=JSON.parse(e.nativeEvent.data);}catch{return;}
    if(msg.type==='success')verifyPayment(msg);
    if(msg.type==='dismiss'&&!proof&&!busy)setPaymentSession(null);
    if(msg.type==='failure')setPaymentMessage(msg.message||'Payment failed, try again.');
  }
  async function bookService(){
    if(!live){Alert.alert('Preview only','Sign in to book a service.');return;}
    if(service.address.trim().length<8||!/^\d{4}-\d{2}-\d{2}$/.test(service.date)){Alert.alert('Check details','Enter address and desired date (YYYY-MM-DD).');return;}
    setBusy(true);
    try{await addDoc(collection(db,'serviceRequests'),{userId:account.uid,customerName:profile.name,email:account.email,phone:profile.phone,...service,status:'Open',createdAt:serverTimestamp()});setService({type:'Installation',address:'',date:'',notes:''});Alert.alert('Request booked','The service desk has received your request.');}
    catch(e){notify('Service booking failed',e);}
    finally{setBusy(false);}
  }
  async function saveProfile(){setBusy(true);try{await updateDoc(doc(db,'users',account.uid),profileEdit);setProfileEdit(null);Alert.alert('Profile saved');}catch(e){notify('Save failed',e);}finally{setBusy(false);}}
  const wrap=(child)=><SafeAreaView style={{flex:1,backgroundColor:theme.bg,paddingTop:Platform.OS==='android'?26:0}}><StatusBar style={isDark?'light':'dark'}/>{child}</SafeAreaView>;
  if(!configured&&!preview)return wrap(<View style={{flex:1,justifyContent:'center',padding:24,gap:15}}><Text style={{fontSize:38,fontWeight:'900',color:theme.accent}}>AquaPure</Text><Heading theme={theme}>Pure water. Simple shopping.</Heading><Caption theme={theme}>Firebase is not configured. Add the settings from mobile/.env.example before starting the live customer, dealer and order flow.</Caption><Button theme={theme} onPress={()=>{setPreview(true);setProducts(catalog);}}>Explore offline catalog</Button><Caption theme={theme}>Offline preview is clearly separate from real Firestore orders.</Caption></View>);
  if(checking&&!preview)return wrap(<View style={{flex:1,justifyContent:'center',alignItems:'center'}}><ActivityIndicator size="large" color={theme.accent}/><Caption theme={theme}>Connecting AquaPure…</Caption></View>);
  if(account&&!profile&&!preview)return wrap(<View style={{flex:1,justifyContent:'center',padding:22,gap:14}}><Heading theme={theme}>Completing account setup</Heading><Caption theme={theme}>{profileError||'Waiting for your profile…'}</Caption><Button theme={theme} onPress={()=>signOut(auth)}>Sign out</Button></View>);
  if(!profile&&!preview)return wrap(<KeyboardAvoidingView style={{flex:1}} behavior={Platform.OS==='ios'?'padding':undefined}><ScrollView contentContainerStyle={{padding:24,justifyContent:'center',flexGrow:1,gap:12}} keyboardShouldPersistTaps="handled"><View style={{backgroundColor:theme.accent2,padding:18,borderRadius:22,marginBottom:8}}><Text style={{color:theme.accent,fontWeight:'900',fontSize:32,letterSpacing:-1}}>AquaPure</Text><Text style={{color:theme.ink,fontSize:18,fontWeight:'700',marginTop:5}}>Cleaner water, closer to home.</Text><Caption theme={theme}>Purifiers, pumps, dispensers and care essentials.</Caption></View><Heading theme={theme}>{mode==='signin'?'Welcome back':'Create an account'}</Heading><Caption theme={theme}>{mode==='signin'?'Sign in with your customer or approved dealer account.':'Choose your customer or dealer account type.'}</Caption>{mode==='signup'&&<><View style={{flexDirection:'row',gap:8,marginBottom:8}}>{['Customer','Dealer'].map(r=><Button key={r} theme={theme} secondary={role!==r} style={{flex:1}} onPress={()=>setRole(r)}>{r}</Button>)}</View><Field theme={theme} label="Full name" value={name} onChangeText={setName} placeholder="Your name"/><Field theme={theme} label="Phone" value={phone} onChangeText={setPhone} keyboardType="phone-pad" placeholder="Mobile number"/>{role==='Dealer'&&<Field theme={theme} label="Company / shop" value={company} onChangeText={setCompany}/>}</>}
  <Field theme={theme} label="Email" value={email} onChangeText={setEmail} keyboardType="email-address" autoCapitalize="none" placeholder="you@example.com"/><Field theme={theme} label="Password" value={password} onChangeText={setPassword} secureTextEntry placeholder="At least 6 characters"/><Button theme={theme} disabled={busy} onPress={submitAuth}>{busy?'Please wait…':mode==='signin'?'Sign in':'Create account'}</Button><Pressable onPress={()=>setMode(mode==='signin'?'signup':'signin')} style={{alignItems:'center',padding:12}}><Text style={{color:theme.accent,fontWeight:'800'}}>{mode==='signin'?'New here? Create an account':'Already registered? Sign in'}</Text></Pressable></ScrollView></KeyboardAvoidingView>);
  if(profile?.role==='Admin')return wrap(<View style={{flex:1,justifyContent:'center',padding:24,gap:12}}><Heading theme={theme}>Administrator account</Heading><Caption theme={theme}>Please use the web admin console for management.</Caption><Button theme={theme} onPress={()=>signOut(auth)}>Sign out</Button></View>);
  const cardSize=Math.min(164,Math.floor((Dimensions.get('window').width-60)/2));
  return wrap(<>
    <View style={{paddingHorizontal:18,paddingVertical:13,backgroundColor:theme.paper,borderBottomWidth:1,borderBottomColor:theme.line,flexDirection:'row',alignItems:'center',justifyContent:'space-between'}}><View><Text style={{fontSize:23,color:theme.accent,fontWeight:'900',letterSpacing:-.8}}>AquaPure</Text><Caption theme={theme}>{preview?'Offline preview':dealer?'Dealer · '+profile.dealerStatus:'Water essentials'}</Caption></View><Pressable onPress={()=>setDark(x=>!x)} style={{backgroundColor:theme.accent2,padding:11,borderRadius:12}}><Text style={{color:theme.ink,fontSize:19}}>{isDark?'☀':'☾'}</Text></Pressable></View>
    <ScrollView key={tab} contentContainerStyle={{padding:16,paddingBottom:28,gap:12}} keyboardShouldPersistTaps="handled">
    {tab==='Shop'&&<>
      <View style={{backgroundColor:theme.accent2,padding:20,borderRadius:22,gap:7}}><Caption theme={theme}>{'HELLO, '+displayName.split(' ')[0].toUpperCase()}</Caption><Heading theme={theme} style={{fontSize:27}}>Find your flow.</Heading><Text style={{color:theme.muted,fontSize:14,lineHeight:20}}>{dealer?'Wholesale water solutions for your business.':'Everything your water system needs, all in one place.'}</Text><Text style={{color:theme.accent,fontWeight:'800'}}>{products.length} products · {dealer?'Wholesale pricing':'Quality essentials'}</Text></View>
      {dealer&&!approved&&<Card theme={theme}><Text style={{color:theme.danger,fontWeight:'800'}}>Dealer account: {profile.dealerStatus}</Text><Caption theme={theme}>Browse products; ordering unlocks after admin approval.</Caption></Card>}
      {catalogError&&<Caption theme={theme}>Live catalog error: {catalogError}</Caption>}{live&&!catalogReady&&<Caption theme={theme}>Loading live catalog…</Caption>}
      <TextInput value={search} onChangeText={setSearch} placeholder="Search purifiers, filters, pumps…" placeholderTextColor={theme.muted} style={{backgroundColor:theme.paper,borderColor:theme.line,borderWidth:1,borderRadius:14,padding:14,color:theme.ink}}/>
      <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{gap:8}}>{categories.map(c=><Pressable key={c} onPress={()=>setCategory(c)} style={{paddingVertical:10,paddingHorizontal:15,borderRadius:22,backgroundColor:category===c?theme.accent:theme.paper,borderWidth:1,borderColor:category===c?theme.accent:theme.line}}><Text style={{fontWeight:'700',color:category===c?(isDark?theme.bg:'#fff'):theme.ink}}>{c}</Text></Pressable>)}</ScrollView>
      <View style={{flexDirection:'row',justifyContent:'space-between',alignItems:'center'}}><Heading theme={theme}>{category==='All'?'All essentials':category}</Heading><Caption theme={theme}>{list.length} items</Caption></View>
      {!list.length&&<Empty theme={theme} title="No products found" message={live&&catalogReady&&!products.length?'Seed the Firestore products first.':'Try a different search.'}/>}
      <View style={{flexDirection:'row',flexWrap:'wrap',justifyContent:'space-between',rowGap:12}}>{list.map(p=><Card theme={theme} key={p.id} style={{width:'48.5%',padding:9,gap:7}}><Pressable onPress={()=>setSelected(p)} style={{alignItems:'center'}}><ProductImage index={p.imageIndex} size={cardSize}/></Pressable><Caption theme={theme} style={{fontSize:11}}>{p.category.toUpperCase()}</Caption><Pressable onPress={()=>setSelected(p)}><Text numberOfLines={2} style={{fontSize:14,fontWeight:'800',color:theme.ink,lineHeight:19,minHeight:38}}>{p.name}</Text></Pressable><Text style={{fontSize:17,color:theme.accent,fontWeight:'900'}}>{money(price(p))}</Text>{dealer&&approved&&<Caption theme={theme} style={{textDecorationLine:'line-through'}}>{money(p.pricePaisa)}</Caption>}<Button theme={theme} disabled={dealer&&!approved} onPress={()=>add(p)} style={{paddingVertical:10}}>{cart[p.id]?'Add more ('+cart[p.id]+')':dealer?'Add '+min+' units':'Add to cart'}</Button></Card>)}</View>
    </>}
    {tab==='Cart'&&<>
      <Heading theme={theme}>{checkout?'Delivery & payment':'Your cart'}</Heading>
      {!cartLines.length?<Empty theme={theme} title="Your cart is empty" message="Browse our catalog and add your essentials."/>:
      <>{!checkout&&cartLines.map(({product:p,quantity:q})=><Card key={p.id} theme={theme} style={{flexDirection:'row',gap:12}}><ProductImage index={p.imageIndex} size={76}/><View style={{flex:1,gap:6}}><Text style={{fontWeight:'800',color:theme.ink}}>{p.name}</Text><Text style={{fontWeight:'800',color:theme.accent}}>{money(price(p)*q)}</Text><View style={{flexDirection:'row',alignItems:'center',gap:12}}><Pressable onPress={()=>changeQty(p.id,-(dealer?5:1))} style={styles.qty}><Text style={styles.qtyText}>−</Text></Pressable><Text style={{color:theme.ink,fontWeight:'800'}}>{q}</Text><Pressable onPress={()=>changeQty(p.id,dealer?5:1)} style={styles.qty}><Text style={styles.qtyText}>+</Text></Pressable><Pressable onPress={()=>setCart(c=>{const n={...c};delete n[p.id];return n;})}><Text style={{color:theme.danger,fontSize:12,fontWeight:'700'}}>Remove</Text></Pressable></View></View></Card>)}
      {checkout&&<Card theme={theme}><Heading theme={theme}>Delivery address</Heading><Field theme={theme} label="Address / building" value={address.line} onChangeText={v=>setAddress(a=>({...a,line:v}))} placeholder="Street, house number, area"/><Field theme={theme} label="City" value={address.city} onChangeText={v=>setAddress(a=>({...a,city:v}))}/><Field theme={theme} label="PIN code" value={address.pincode} onChangeText={v=>setAddress(a=>({...a,pincode:v}))} keyboardType="number-pad" maxLength={6}/><Field theme={theme} label="Delivery phone" value={address.phone} onChangeText={v=>setAddress(a=>({...a,phone:v}))} keyboardType="phone-pad"/><Button theme={theme} secondary onPress={()=>{const point=address.lat==null?null:{lat:address.lat,lng:address.lng};setMapOrigin(point);setMapPoint(point);setMapOpen(true);}}>{address.lat!=null?'Change map location':'Choose delivery location on map'}</Button>{address.lat!=null&&<Caption theme={theme}>Selected: {address.lat.toFixed(5)}, {address.lng.toFixed(5)}</Caption>}</Card>}
      <Card theme={theme} style={{gap:10}}><Heading theme={theme}>Order summary</Heading><View style={{flexDirection:'row',justifyContent:'space-between'}}><Caption theme={theme}>{count} units · Delivery included</Caption><Text style={{color:theme.ink,fontSize:20,fontWeight:'900'}}>{money(total)}</Text></View>
      {checkout?<><Button theme={theme} disabled={busy} onPress={()=>beginPayment('razorpay')}>{busy?'Connecting…':'Pay with Razorpay (test)'}</Button><Button theme={theme} secondary disabled={busy} onPress={()=>beginPayment('cod')}>Place COD order</Button><Caption theme={theme}>Test payments do not charge real money. Live prices are verified by the server.</Caption><Pressable onPress={()=>setCheckout(false)}><Caption theme={theme}>← Back to cart</Caption></Pressable></>:<Button theme={theme} onPress={()=>setCheckout(true)}>Continue to checkout</Button>}</Card></>}
    </>}
    {tab==='Orders'&&<><Heading theme={theme}>Order history</Heading>{orderError&&<Caption theme={theme}>{orderError}</Caption>}{!orders.length&&<Empty theme={theme} title="No orders yet" message="Your placed orders appear here automatically."/>}{orders.map(o=><Card theme={theme} key={o.id} style={{gap:7}}><View style={{flexDirection:'row',justifyContent:'space-between',gap:8}}><Text selectable style={{fontWeight:'900',color:theme.ink,flex:1}}>{o.id}</Text><Text style={{color:theme.accent,fontWeight:'800'}}>{o.status}</Text></View><Caption theme={theme}>{when(o.createdAt)} · {o.paymentMethod} · {o.paymentStatus}</Caption>{o.items?.map(i=><View key={i.productId} style={{flexDirection:'row',justifyContent:'space-between',gap:8}}><Text style={{color:theme.ink,flex:1,fontSize:13}}>{i.quantity} × {i.name}</Text><Text style={{color:theme.ink,fontWeight:'700'}}>{money(i.lineTotalPaisa)}</Text></View>)}<Text style={{fontWeight:'900',fontSize:18,color:theme.accent}}>{money(o.totalPaisa)}</Text></Card>)}</>}
    {tab==='Service'&&<><Heading theme={theme}>Book a service</Heading><Caption theme={theme}>Installation, repairs and filter maintenance.</Caption><Card theme={theme} style={{gap:8}}><Text style={{color:theme.ink,fontWeight:'800'}}>Service type</Text><View style={{flexDirection:'row',flexWrap:'wrap',gap:7}}>{['Installation','Filter replacement','Repair','General maintenance'].map(x=><Button key={x} theme={theme} secondary={x!==service.type} onPress={()=>setService(s=>({...s,type:x}))}>{x}</Button>)}</View><Field theme={theme} label="Service address" value={service.address} onChangeText={v=>setService(s=>({...s,address:v}))} multiline/><Field theme={theme} label="Preferred date (YYYY-MM-DD)" value={service.date} onChangeText={v=>setService(s=>({...s,date:v}))} placeholder="2027-01-15"/><Field theme={theme} label="Notes (optional)" value={service.notes} onChangeText={v=>setService(s=>({...s,notes:v}))} multiline/><Button theme={theme} disabled={busy} onPress={bookService}>Submit service request</Button></Card><Heading theme={theme}>My requests</Heading>{requests.length===0&&<Caption theme={theme}>No service requests yet.</Caption>}{requests.map(r=><Card theme={theme} key={r.id}><Text style={{fontWeight:'800',color:theme.ink}}>{r.type} · {r.status}</Text><Caption theme={theme}>{r.date} · {r.address}</Caption></Card>)}</>}
    {tab==='Profile'&&<><Heading theme={theme}>Your profile</Heading><Card theme={theme} style={{gap:8}}><Text style={{fontSize:22,color:theme.ink,fontWeight:'900'}}>{displayName}</Text><Caption theme={theme}>{profile?.email||'Offline preview'}</Caption><Text style={{color:theme.accent,fontWeight:'800'}}>{profile?.role||'Guest'}</Text>{dealer&&<Caption theme={theme}>Dealer status: {profile.dealerStatus}</Caption>}{live&&<>{profileEdit?<><Field theme={theme} label="Name" value={profileEdit.name} onChangeText={v=>setProfileEdit(a=>({...a,name:v}))}/><Field theme={theme} label="Phone" value={profileEdit.phone} onChangeText={v=>setProfileEdit(a=>({...a,phone:v}))}/>{dealer&&<Field theme={theme} label="Company" value={profileEdit.company} onChangeText={v=>setProfileEdit(a=>({...a,company:v}))}/>}<Button theme={theme} disabled={busy} onPress={saveProfile}>Save profile</Button></>:<Button theme={theme} secondary onPress={()=>setProfileEdit({name:profile.name,phone:profile.phone,company:profile.company||''})}>Edit profile</Button>}<Button theme={theme} secondary onPress={async()=>{try{const result=await enablePush(account.uid);Alert.alert('Push notifications',result.message);}catch(e){notify('Push setup failed',e);}}}>Enable push notifications</Button></>}<Button theme={theme} secondary onPress={()=>setDark(v=>!v)}>{isDark?'Switch to light mode':'Switch to dark mode'}</Button>{live?<Button theme={theme} onPress={()=>signOut(auth)}>Sign out</Button>:<Button theme={theme} onPress={()=>{setPreview(false);setCart({});}}>Exit preview</Button>}</Card></>}
    </ScrollView>
    <View style={{backgroundColor:theme.paper,borderTopColor:theme.line,borderTopWidth:1,flexDirection:'row',paddingVertical:9,justifyContent:'space-around'}}>{tabs.map(([t,icon])=><Pressable key={t} onPress={()=>{setTab(t);setCheckout(false);}} accessibilityRole="tab" accessibilityState={{selected:tab===t}} style={{alignItems:'center',flex:1,gap:3}}><Text style={{fontSize:21,color:tab===t?theme.accent:theme.muted}}>{icon}{t==='Cart'&&count>0?' '+count:''}</Text><Text style={{fontSize:11,fontWeight:tab===t?'900':'600',color:tab===t?theme.accent:theme.muted}}>{t}</Text></Pressable>)}</View>
    <Modal visible={!!selected} animationType="slide" onRequestClose={()=>setSelected(null)}><SafeAreaView style={{flex:1,backgroundColor:theme.bg,paddingTop:30}}><ScrollView contentContainerStyle={{padding:22,gap:12}}>{selected&&<><Pressable onPress={()=>setSelected(null)}><Text style={{color:theme.accent,fontWeight:'800'}}>← Back to products</Text></Pressable><Pressable onPress={()=>setZoom(selected)} style={{alignItems:'center'}}><ProductImage index={selected.imageIndex} size={Math.min(Dimensions.get('window').width-48,350)}/></Pressable><Caption theme={theme} style={{textAlign:'center'}}>Tap image to enlarge</Caption><Caption theme={theme}>{selected.category} · {selected.id}</Caption><Heading theme={theme} style={{fontSize:28}}>{selected.name}</Heading><Text style={{color:theme.accent,fontSize:25,fontWeight:'900'}}>{money(price(selected))}</Text><Caption theme={theme}>{selected.description}</Caption><Button theme={theme} disabled={dealer&&!approved} onPress={()=>{add(selected);setSelected(null);}}>{dealer?'Add '+min+' units to cart':'Add to cart'}</Button></>}</ScrollView></SafeAreaView></Modal>
    <Modal visible={!!zoom} animationType="fade" onRequestClose={()=>setZoom(null)} transparent><Pressable onPress={()=>setZoom(null)} style={{flex:1,backgroundColor:'#071A20EE',justifyContent:'center',alignItems:'center',gap:18}}>{zoom&&<ProductImage index={zoom.imageIndex} size={Dimensions.get('window').width-20}/>}<Text style={{color:'white'}}>Tap to close</Text></Pressable></Modal>
    <Modal visible={mapOpen} animationType="slide" onRequestClose={()=>setMapOpen(false)}><SafeAreaView style={{flex:1,backgroundColor:theme.paper,paddingTop:30}}><View style={{padding:14,gap:8}}><Heading theme={theme}>Delivery location</Heading><Caption theme={theme}>Select the delivery point. Street address stays separately editable.</Caption></View><WebView originWhitelist={['*']} source={{html:mapHtml(mapOrigin)}} onMessage={e=>{try{setMapPoint(JSON.parse(e.nativeEvent.data));}catch{}}} style={{flex:1}}/><View style={{padding:14,gap:8}}><Caption theme={theme}>{mapPoint?mapPoint.lat.toFixed(5)+', '+mapPoint.lng.toFixed(5):'Tap map to choose coordinates.'}</Caption><Button theme={theme} disabled={!mapPoint} onPress={()=>{setAddress(a=>({...a,...mapPoint}));setMapOpen(false);}}>Confirm map point</Button><Button theme={theme} secondary onPress={()=>setMapOpen(false)}>Cancel</Button></View></SafeAreaView></Modal>
    <Modal visible={!!paymentSession} animationType="slide" onRequestClose={()=>{if(!busy&&!proof)setPaymentSession(null);}}><SafeAreaView style={{flex:1,backgroundColor:theme.paper,paddingTop:30}}>{paymentSession&&<><View style={{padding:14}}><Heading theme={theme}>Razorpay test checkout</Heading><Caption theme={theme}>Order {paymentSession.orderId}</Caption></View>{!proof?<WebView source={{html:razorHtml(paymentSession,profile),baseUrl:(apiBase||'https://localhost')+'/'}} originWhitelist={['*']} javaScriptEnabled domStorageEnabled onMessage={paymentEvent} style={{flex:1}}/>:<View style={{flex:1,justifyContent:'center',padding:18,gap:14}}><Text style={{color:theme.ink}}>{paymentMessage}</Text><Button theme={theme} disabled={busy} onPress={()=>verifyPayment(proof)}>{busy?'Verifying…':'Retry payment verification'}</Button></View>}<View style={{padding:14,gap:8}}>{!proof&&paymentMessage?<Caption theme={theme}>{paymentMessage}</Caption>:null}<Button theme={theme} secondary disabled={busy||!!proof} onPress={()=>setPaymentSession(null)}>Cancel checkout</Button></View></>}</SafeAreaView></Modal>
    <Modal visible={!!success} transparent animationType="fade" onRequestClose={()=>setSuccess(null)}><View style={{flex:1,backgroundColor:'#071A20AA',justifyContent:'center',padding:22}}>{success&&<Card theme={theme} style={{padding:24,gap:12}}><Text style={{fontSize:38,color:theme.accent}}>✓</Text><Heading theme={theme}>Order placed!</Heading><Caption theme={theme}>Your order ID</Caption><Text selectable style={{color:theme.ink,fontWeight:'900'}}>{success.orderId}</Text><Caption theme={theme}>Synced to Firestore and the admin dashboard.</Caption>{success.notification&&Object.entries(success.notification).map(([k,v])=><Caption key={k} theme={theme}>{k}: {v}</Caption>)}<Button theme={theme} onPress={()=>setSuccess(null)}>View order history</Button></Card>}</View></Modal>
  </>);
}
const styles=StyleSheet.create({qty:{backgroundColor:'#E1F4F2',borderRadius:8,width:30,height:30,justifyContent:'center',alignItems:'center'},qtyText:{color:'#087D89',fontWeight:'900',fontSize:19}});
