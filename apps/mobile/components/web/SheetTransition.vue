<template><Transition name="ms-popover" @before-enter="revive" @before-leave="retire"><slot/></Transition></template>
<script setup lang="ts">
// Web-only: keep DOM transitions outside native .uvue components.
function retire(element:Element){element.setAttribute('inert','');element.setAttribute('aria-hidden','true')}
function revive(element:Element){element.removeAttribute('inert');element.removeAttribute('aria-hidden')}
</script>
