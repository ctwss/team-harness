<template>
  <view class="build-source">
    <view v-if="kind==='catalog'" class="build-catalog" data-testid="build-catalog" :aria-label="t('buildTypeChoose')">
      <view class="build-catalog-head">
        <text class="build-catalog-title" data-testid="build-catalog-title">{{t('buildCatalogTitle')}}</text>
        <button role="button" tabindex="0" @keydown="activate" type="button" class="build-icon-button" :aria-label="t('buildClose')" @click="$emit('close')"><Icon name="close" :size="18"/></button>
      </view>
      <view class="build-catalog-grid">
        <button role="button" tabindex="0" @keydown="activate"
          v-for="item in buildTypes"
          :key="item.id"
          type="button"
          class="build-catalog-item"
          :data-testid="'build-type-'+item.id"
          :aria-label="t(item.label)"
          @click="$emit('pick',item.id)"
        >
          <view class="build-catalog-preview" :data-testid="'build-type-'+item.id+'-preview'">
            <RawImage v-if="previewFor(item)" :src="previewSrc(previewFor(item))"/>
            <Icon v-else name="sparkles" :size="32"/>
          </view>
          <view class="build-catalog-label"><text>{{t(item.label)}}</text><text v-if="item.studioOnly" class="build-catalog-badge">{{t('buildStudioOnly')}}</text></view>
        </button>
      </view>
    </view>

    <view v-else-if="kind==='mobile'" class="build-website" data-testid="build-mobile-panel">
      <view class="build-website-header"><text class="build-website-title">构建一个移动应用</text><button role="button" tabindex="0" @keydown="activate" type="button" class="build-icon-button" :aria-label="t('buildClose')" @click="$emit('close')"><Icon name="close" :size="18"/></button></view>
      <view class="build-ideas-grid"><button role="button" tabindex="0" @keydown="activate" type="button" class="build-idea-card" data-testid="mobile-idea-expense" @click="$emit('idea',expensePrompt)"><view class="build-idea-icon"><Icon name="file" :size="16"/></view><text class="build-idea-label">构建报销及审批应用</text></button></view>
    </view>
    <view v-else class="build-website" data-testid="build-website-panel">
      <view class="build-website-header">
        <text class="build-website-title" data-testid="build-website-title">{{t('buildWebsiteTitle')}}</text>
        <view class="build-website-actions">
          <button role="button" tabindex="0" @keydown="activate" type="button" class="build-icon-button" data-testid="website-templates-prev" :aria-label="t('buildPrevious')" :aria-disabled="atStart?'true':'false'" :data-disabled="atStart" @click="scrollTemplates(-1)"><Icon name="back" :size="16"/></button>
          <button role="button" tabindex="0" @keydown="activate" type="button" class="build-icon-button" data-testid="website-templates-next" :aria-label="t('buildNext')" :aria-disabled="atEnd?'true':'false'" :data-disabled="atEnd" @click="scrollTemplates(1)"><Icon name="forward" :size="16"/></button>
          <button role="button" tabindex="0" @keydown="activate" type="button" class="build-icon-button" :aria-label="t('buildClose')" @click="$emit('close')"><Icon name="close" :size="16"/></button>
        </view>
      </view>
      <scroll-view scroll-x class="build-template-scroller" :scroll-left="scrollLeft" @scroll="onScroll">
        <view class="build-template-track">
          <button role="button" tabindex="0" @keydown="activate"
            v-for="(template,index) in websiteTemplates"
            :key="template.name"
            type="button"
            class="build-template-card"
            :data-testid="index===0?'website-template-ecommerce':'website-template-'+template.preview+'-'+index"
            :aria-pressed="selected===template.name?'true':'false'"
            :data-selected="selected===template.name"
            @click="toggleTemplate(template.name)"
          >
            <text class="build-template-name" :data-testid="index===0?'website-template-ecommerce-title':''">{{t(template.labelKey)}}</text>
            <view class="build-template-preview" :data-testid="index===0?'website-template-ecommerce-preview':''">
              <view class="build-mini-browser" :data-testid="index===0?'website-template-ecommerce-browser':''">
                <view class="build-mini-toolbar"><text class="build-mini-dot" data-tone="error"/><text class="build-mini-dot" data-tone="warning"/><text class="build-mini-dot" data-tone="success"/><text class="build-mini-url"/></view>
                <view class="build-mini-body" :data-preview="template.preview">
                  <template v-if="template.preview==='ecommerce'">
                    <text class="mini-ecommerce-title">{{t('buildTemplateHistory')}}</text>
                    <view class="mini-products"><view v-for="cell in [0,1,2,3]" :key="cell" class="mini-product" :data-active="cell===2"><view class="mini-product-icon"/></view></view>
                  </template>
                  <template v-else-if="template.preview==='landing'">
                    <view class="mini-dot"/><text class="mini-landing-title">{{t('buildTemplateLandingHeadline')}}</text><view class="mini-cta"/>
                  </template>
                  <template v-else-if="template.preview==='dashboard'">
                    <view class="mini-dot"/><text class="mini-dashboard-title">{{t('buildTemplateDashboardTitle')}}</text><view class="mini-bar"/><view class="mini-panel"/>
                  </template>
                  <template v-else>
                    <view class="mini-dot"/><text class="mini-profile-title">{{t('buildTemplateAboutUs')}}</text><view class="mini-rule"/><view class="mini-photos"><view class="mini-photo"/><view class="mini-photo"/></view>
                  </template>
                </view>
              </view>
            </view>
          </button>
        </view>
      </scroll-view>
      <view class="build-ideas-header">
        <text class="build-panel-title">{{t('buildExploreIdeas')}}</text>
        <button role="button" tabindex="0" @keydown="activate" type="button" class="build-icon-button" :aria-label="t('buildRefreshIdeas')" @click="refreshIdeas"><Icon name="retry" :size="16"/></button>
      </view>
      <view class="build-ideas-grid">
        <button role="button" tabindex="0" @keydown="activate" v-for="(idea,index) in ideas" :key="idea.title" type="button" class="build-idea-card" :data-testid="'website-idea-'+index" @click="$emit('idea',idea.prompt)">
          <view class="build-idea-icon"><Icon name="sparkles" :size="16"/></view>
          <text class="build-idea-label">{{t(idea.labelKey)}}</text>
        </button>
      </view>
    </view>
  </view>
</template>

<script>
import Icon from '../Icon.uvue'
import {h} from 'vue'
import {buildTypes,websiteTemplates} from '../../../../packages/demo/build-types'
import {expenseOriginalPrompt} from '../../../../packages/demo/mock/recorded-expense-conversation'
import {text as t} from '../../../../packages/demo/i18n'
import {activateWebButton as activate} from '../../../../packages/demo/web-ui'
const RawImage={props:{src:{type:String,required:true}},render(){return h('img',{src:this.src,alt:'',class:'build-preview-img'})}}
export default {
  name:'BuildPanel',
  props:{dark:{type:Boolean,default:false},kind:{type:String,default:'catalog'}},
  components:{Icon,RawImage},
  emits:['pick','close','idea'],
  data(){return {buildTypes,websiteTemplates,expensePrompt:expenseOriginalPrompt,selected:'',refreshSeed:0,atStart:true,atEnd:false,scrollLeft:0}},
  computed:{
    ideas(){
      const template=this.websiteTemplates.find(item=>item.name===this.selected)
      const base=(template||this.websiteTemplates[0]).ideas
      return base.map((_,index)=>base[(index+this.refreshSeed)%base.length])
    }
  },
  methods:{
    t,activate,
    previewSrc(name){return new URL('static/build-previews/'+name,document.baseURI).href},
    previewFor(item){return this.dark&&item.previewDark?item.previewDark:item.preview},
    toggleTemplate(name){this.selected=this.selected===name?'':name},
    refreshIdeas(){this.refreshSeed+=1},
    scrollTemplates(direction){this.scrollLeft=Math.max(0,this.scrollLeft+direction*180)},
    onScroll(event){
      const left=Number(event?.detail?.scrollLeft??0)
      this.scrollLeft=left
      this.atStart=left<=1
    }
  }
}
</script>

<style>
.build-source{display:flex;flex-direction:column;width:100%}
.build-catalog{display:flex;flex-direction:column;margin-bottom:12px;padding:16px;border-radius:24px;background:var(--surface);box-shadow:0 0 0 1px var(--line);max-height:70vh;overflow-y:auto}
.build-catalog-head{display:flex;flex-direction:row;align-items:center;justify-content:space-between;gap:8px;margin-bottom:12px}
.build-catalog-title{font-size:16px;line-height:24px;font-weight:500;color:var(--text)}
.build-catalog-grid{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:16px 12px}
.build-catalog-item{display:flex;flex-direction:column;align-items:center;gap:8px;padding:0;border:0;background:transparent;color:var(--text)}
.build-catalog-preview{position:relative;display:flex;align-items:center;justify-content:center;width:100%;aspect-ratio:16/9;overflow:hidden;border-radius:10px;background:var(--surface2);color:var(--secondary)}
.build-preview-img{position:absolute;left:0;top:0;width:100%;height:100%}
.build-catalog-label{display:flex;flex-direction:column;align-items:center;justify-content:center;min-height:36px;font-size:14px;line-height:20px;color:var(--text)}
.build-catalog-badge{font-size:12px;line-height:16px;color:var(--muted)}
.build-website{display:flex;flex-direction:column;gap:12px;margin:20px 0 0;padding:12px 12px 24px;border-radius:24px;background:var(--surface);box-shadow:0 0 0 1px var(--line);max-height:70vh;overflow-y:auto;width:100%;box-sizing:border-box}
.build-website-header{display:flex;flex-direction:row;align-items:center;justify-content:space-between;gap:8px;min-height:32px;padding-left:12px}
.build-website-title{flex:1;min-width:0;font-size:14px;line-height:20px;font-weight:500;color:var(--text);overflow:hidden;text-overflow:ellipsis;white-space:nowrap}
.build-panel-title{font-size:14px;line-height:20px;font-weight:500;color:var(--text)}
.build-website-actions{display:flex;flex-direction:row;align-items:center;gap:4px}
.build-icon-button{display:flex;align-items:center;justify-content:center;width:44px;height:44px;padding:0;border:0;background:transparent;color:var(--secondary)}
.build-source [role=button]:focus-visible{outline:2px solid var(--focus);outline-offset:2px}
.build-icon-button[data-disabled=true]{opacity:.4}
.build-template-scroller{width:100%;overflow-x:auto;overflow-y:hidden;white-space:nowrap}
.build-template-track{display:flex;flex-direction:row;gap:12px;width:max-content}
.build-template-card{position:relative;display:flex;flex-direction:column;align-items:center;width:177px;height:100px;flex:none;overflow:hidden;padding:0;border:1px solid var(--line);border-radius:12px;background:var(--surface2);color:var(--text)}
.build-template-card[data-selected=true]{border-color:transparent;box-shadow:inset 0 0 0 2px #2f6bff}
.build-template-name{display:flex;align-items:center;justify-content:center;width:100%;height:36px;padding:0 10px;font-size:14px;line-height:20px}
.build-template-preview{position:relative;display:block;width:100%;height:64px;margin-top:auto;overflow:hidden}
.build-mini-browser{position:absolute;left:50%;top:0;width:120px;height:82px;transform:translateX(-50%);overflow:hidden;border:1px solid var(--line);border-radius:6px 6px 0 0;background:var(--surface)}
.build-mini-toolbar{display:flex;flex-direction:row;align-items:center;height:15px;gap:3px;padding:0 6px;border-bottom:1px solid var(--line)}
.build-mini-dot{display:block;width:3px;height:3px;border-radius:50%}
.build-mini-dot[data-tone=error]{background:#e05c5c}
.build-mini-dot[data-tone=warning]{background:#e0a95c}
.build-mini-dot[data-tone=success]{background:#5cbf7a}
.build-mini-url{display:block;margin-left:10px;width:30px;height:3px;border-radius:999px;background:var(--line)}
.build-mini-body{display:flex;flex-direction:column;height:66px;width:100%;box-sizing:border-box;padding:5px 7px 0}
.mini-ecommerce-title{font-size:5px;line-height:7px;font-weight:500;color:var(--text);text-align:left}
.mini-products{display:flex;flex-direction:row;gap:3px;margin-top:4px}
.mini-product{display:flex;align-items:center;justify-content:center;width:22px;height:28px;border:1px solid var(--line);border-radius:2px;background:var(--surface2)}
.mini-product[data-active=true]{border-color:#2f6bff;background:#e8eeff}
.mini-product-icon{width:8px;height:8px;border-radius:1px;background:var(--line)}
.mini-dot{width:4px;height:4px;border-radius:50%;background:#2f6bff}
.mini-landing-title{margin-top:8px;width:100%;text-align:center;font-size:5px;line-height:6px;font-weight:500;color:var(--text)}
.mini-cta{margin:4px auto 0;width:18px;height:6px;border-radius:2px;background:#2f6bff}
.mini-dashboard-title{margin-top:5px;font-size:5px;line-height:7px;font-weight:500;color:var(--text);text-align:left}
.mini-bar{margin-top:2px;width:100%;height:3px;border-radius:999px;background:var(--line)}
.mini-panel{margin-top:3px;width:100%;height:23px;border:1px dashed var(--line);border-radius:2px}
.mini-profile-title{margin:7px auto 0;text-align:center;font-size:5px;line-height:7px;font-weight:500;color:var(--text)}
.mini-rule{margin:2px auto 0;width:24px;height:1px;background:var(--text)}
.mini-photos{display:flex;flex-direction:row;justify-content:center;gap:4px;margin-top:4px}
.mini-photo{width:27px;height:18px;background:var(--surface2)}
.build-mini-body[data-preview=ecommerce]{background:linear-gradient(180deg,#fff 24%,#f3eee6 24%,#f3eee6 100%)}
.build-mini-body[data-preview=landing]{background:linear-gradient(180deg,#eef2ff 0,#eef2ff 30%,#fff 30%,#fff 100%)}
.build-mini-body[data-preview=dashboard]{background:linear-gradient(90deg,#f7f7f7 0,#f7f7f7 24%,#fff 24%,#fff 100%)}
.build-mini-body[data-preview=profile]{background:linear-gradient(180deg,#f5f5f0 0,#f5f5f0 30%,#fff 30%,#fff 100%)}
.build-ideas-header{display:flex;flex-direction:row;align-items:center;justify-content:space-between;gap:8px;min-height:32px;padding-left:12px;padding-top:4px}
.build-ideas-grid{display:flex;flex-direction:column;gap:12px}
.build-idea-card{display:flex;flex-direction:column;align-items:flex-start;justify-content:space-between;gap:12px;width:100%;min-height:112px;padding:12px;border:1px solid var(--line);border-radius:12px;background:transparent;text-align:left}
.build-idea-icon{display:flex;flex-direction:row;align-items:center;width:100%;color:var(--secondary)}
.build-idea-label{font-size:14px;line-height:20px;color:var(--secondary)}
</style>
