// Run with Node 22. No DOM, API key or installed dependencies required.
import {createFoldChat} from './foldchat.mjs'
const fc=createFoldChat({features:{branching:false},theme:'inherit'})
const {core,folding,bookmarks,navigation}=fc
if(!folding||!bookmarks||!navigation)throw Error('Enable folding, bookmarks and navigation')
const chat=core.fromEntries('notes','复习笔记',[
 {id:'q1',turn:1,role:'user',content:'时间片是什么？'},
 {id:'a1',turn:1,role:'assistant',content:'一次分配给任务的执行时间。'},
 {id:'q2',turn:2,role:'user',content:'如何理解虚拟内存？'},
 {id:'a2',turn:2,role:'assistant',content:'从地址映射开始。'},
 {id:'q3',turn:3,role:'user',content:'时间片太短会怎样？'}
])
const packs=folding.assign(chat,[],{id:'p',c:chat.id,name:'调度',ids:[],fold:true},['q1','a1','q3'])
const rows=folding.project(chat,packs)
for(const row of rows)console.log(row.p?.fold?row.p.name+' '+row.part+'/'+row.parts:core.toEntry(row.m[0]).content)
const {bookmark}=bookmarks.toggle(chat,[],{id:'bookmark',messageId:'q3'})
const plan=navigation.locate([chat],packs,bookmark)
if(!plan||plan.message.id!=='q3'||plan.expand[0]!=='p')throw Error('Target not resolved')
console.log('临时展开',plan.expand,'定位',plan.message.id)

