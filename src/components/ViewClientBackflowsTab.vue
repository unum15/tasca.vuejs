<template>
  <div>
    <b-tabs vertical pills v-model="current_tab" :key="my_properties.length">
      <b-tab
        v-for="(property, index) in my_properties"
        :key="property.id"
        :active="isActive(index)"
        >
        <template v-slot:title>
          <div style="text-align:left">
            {{ property.name }}
          </div>
        </template>
        <ViewPropertyBackflowsTab v-if="property.id != null" :client_id="client_id" :property_id="property.id" @include-backflow="includeBackflowAssembly" @change-tab="changeTab">
        </ViewPropertyBackflowsTab>
      </b-tab>
    </b-tabs>
    <div v-if="included_backflow_assemblies.length && tab==0">
      <b-form-checkbox v-model="use.client">Client name in filename</b-form-checkbox>
      <b-form-checkbox v-model="use.property">Property name in filename</b-form-checkbox>
      <b-button @click="pdfTag">PDF Tag</b-button>
      <b-button @click="pdfReport">PDF Report</b-button>
    </div>
  </div>
</template>
<script>
import ViewPropertyBackflowsTab from './ViewPropertyBackflowsTab'
import ApiDocuments from '../mixins/ApiDocuments.js'
export default {
  name: 'ViewClientBackflowsTab',
  mixins: [ApiDocuments],
  components: {
    'ViewPropertyBackflowsTab': ViewPropertyBackflowsTab
  },
  props: {
    client_id: {required: true},
    backflow_id: {default: null},
    properties: {required: true}
  },
  data() {
    return {
        property_types: [],
        my_properties: [],
        current_tab: 0,
        change_tab: false,
        included_backflow_assemblies: [],
        use: {
          client: true,
          property: true
        },
        tab: 0,
    }
  },
  created() {
    this.my_properties = this.properties;
    this.showBackflowProperty();
  },
  methods: {
    isActive (index) {
      if((this.change_tab)&&(index == this.properties.length -1)){
        return true
      }
      return false
    },
    pdfTag(){
      const ids = this.included_backflow_assemblies.map(a => a.id);
      this.openApiDocumentFor('/backflow_assemblies/tags/pdf?use_client=' + this.use.client + '&use_property=' + this.use.property, 'backflow_assembly_id', ids, 'backflow_tag_pdf');
    },
    pdfReport(){
      // Assemblies without a test report have nothing to put in the report.
      const ids = this.included_backflow_assemblies
        .filter(a => a.backflow_test_reports && a.backflow_test_reports.length)
        .map(a => a.backflow_test_reports[0].id);
      this.openApiDocumentFor('/backflow_test_reports/pdf?use_client=' + this.use.client + '&use_property=' + this.use.property, 'backflow_test_report_id', ids, 'backflow_pdf');
    },
    includeBackflowAssembly(backflow){
      let others = this.included_backflow_assemblies.filter(a => a.id != backflow.id);
      if(others.length == this.included_backflow_assemblies.length){
        this.included_backflow_assemblies.push(backflow);
      }
      else{
        this.included_backflow_assemblies = others;
      }
    },
    // Opened for one assembly (/client/:id/backflow/:backflow_id): show its property (#21).
    showBackflowProperty(){
      if(!this.backflow_id){
        return;
      }
      this.$http.get('/backflow_assembly/' + this.backflow_id).then(response => {
        const index = this.my_properties.findIndex(p => p.id == response.data.data.property_id);
        if(index >= 0){
          this.current_tab = index;
        }
      });
    },
    changeTab(newTab){
      this.tab = newTab
    }
  }
}

</script>