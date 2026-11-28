<template>
  <div>
    <!-- Clearing an el-select sets '' as Element UI did (Element Plus would set
         undefined, which drops the field from the saved JSON instead of clearing it). -->
    <el-config-provider :value-on-clear="() => ''">
      <router-view></router-view>
    </el-config-provider>
  </div>
</template>
<script>
export default {
  name: 'app',
}
</script>

<style>
#app {
  font-family: 'Avenir', Helvetica, Arial, sans-serif;
  -webkit-font-smoothing: antialiased;
  -moz-osx-font-smoothing: grayscale;
  text-align: center;
  color: #2c3e50;
}
</style>
