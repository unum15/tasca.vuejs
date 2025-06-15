<template>
  <div>
    <TopMenu></TopMenu>
    <header>
      {{ title }}
    </header>
    <b-container>
      <b-row>
        <b-col md="4">
          <b-form-group label="Labor Type">
            <b-form-select
              :options="labor_types"
              value-field="id"
              text-field="name"
              v-model="labor_type_id"
              @input="changeLaborType"
            />
          </b-form-group>
        </b-col>
       </b-row>
    </b-container>
    <main>
      <b-table :items="current_items" :fields="fields" footer>
        <template v-slot:cell(current_labor_type)="data">
          <b-form-checkbox
            @input="save(data.item)"
            v-model="data.item.current_labor_type"
            :value="true"
            :unchecked-value="false"
          />
        </template>
        <template v-slot:cell(sort_order)="data">
          <b-form-input
            @input="save(data.item)"
            v-model="data.item.sort_order"
          >
          </b-form-input>
        </template>
        <template v-slot:cell(name)="data">
          <b-form-input
            type="text"
            @change="save(data.item)"
            v-model="data.item.name"
          >
          </b-form-input>
        </template>
        <template v-slot:cell(notes)="data">
          <b-form-input
            type="text"
            @change="save(data.item)"
            v-model="data.item.notes"
          >
          </b-form-input>
        </template>
        <template v-slot:cell(default)="data">
          <input type="radio"
            name="default_item"
            @change="saveDefault"
            :value="data.item.id"
            v-model="default_item"
            />
            
        </template>
        <template v-slot:cell(delete)="data">
          <img src="@/assets/delete.png" @click.stop="deleteItem(data.item)" fluid alt="-" style="width:20px;cursor:pointer;"/>
        </template>
      </b-table>
      <img src="@/assets/add.png" @click.stop="addItem" fluid alt="-" style="width:20px;cursor:pointer;" />
    </main>
  </div>
</template>
<script>
import TopMenu from './TopMenu'
export default {
  name: 'Edit',
  components: {
    'TopMenu': TopMenu,
  },
  data () {
    return {
      resource : 'Loading...',
      default_item: null,
      settings: {},
      items: [],
      current_items: [],
      labor_types: [],
      labor_type_id: 1,
      default_key: '',
      fields: [
        {
          key: 'current_labor_type',
          label: 'Labor Type'
        },
        {
          key: 'sort_order',
          label: 'Sort Order'
        },
        {
          key: 'name',
          label: 'Name'
        },
        {
          key: 'notes',
          label: 'Notes'
        },
        {
          key: 'default',
          label: 'Default'
        },
        {
          key: 'delete',
          label: 'Delete'
        }
      ]
    }
  },
  created () {
    this.$http.get('/settings').then(response => {
      this.settings = response.data
      this.load();
    })
    if(localStorage.getItem('edit_labor_list-labor_type_id')){
      this.labor_type_id = JSON.parse(localStorage.getItem('edit_labor_list-labor_type_id'))
    }
  },
  methods: {
    load (){
      this.$http.get('/labor_types').then(response => {
        this.labor_types = response.data.data
      })
      this.resource = this.$route.path;
      this.$http.get(this.resource).then(response => {
        if(!response.data.data){
          this.items = response.data
        }
        else{
          this.items = response.data.data
        }
        this.changeLaborType()
      })
      
    },
    save (item) {
      if(item.name == null){
        return;
      }
      const dbItem = JSON.parse(JSON.stringify(item))
      dbItem.labor_types = {}
      for(var i = 0; i < item.labor_types.length; i++){
        console.log(item.labor_types)
        dbItem.labor_types[item.labor_types[i].id] = {
          sort_order: item.labor_types[i].pivot.sort_order
        }
      }
      if(dbItem.current_labor_type){
        dbItem.labor_types[this.labor_type_id] = {
          sort_order: dbItem.sort_order
        }
        const mapping = {
          id: this.labor_type_id,
          pivot: {
            labor_type_id: this.labor_type_id,
            sort_order: item.sort_order
          }
        }
        const index = item.labor_types.findIndex(t => (t.id == this.labor_type_id))
        if(index > -1){
          item.labor_types[index] = mapping
        }
        else{
          item.labor_types.push(mapping)
        }
      }
      else{
        delete(dbItem.labor_types[this.labor_type_id])
        const index = item.labor_types.findIndex(t => (t.pivot.labor_type_id == this.labor_type_id))
        item.labor_types.splice(index, 1)
      }
      if(dbItem.id == null){
        this.$http.post('/'+this.singular, dbItem).then( response => {
          item.id = response.data.id;
          this.load()
        })
      }
      else{
        this.$http.patch('/'+this.singular + '/' + dbItem.id, dbItem).then( () => {
          this.load()
        })
      }
    },
    async saveDefault() {
      const settings = {};
      if(this.settings[this.default_key]){
        settings[this.default_key] = this.default_item
        this.$http.patch('/settings', settings)
      }
      else {
        await this.$http.post('/settings', {name: this.default_key, value: this.default_item.toString()})
      }
      
      
    },
    addItem(){
      var item = {
        id: null,
        sort_order: null,
        name: null,
        current_labor_type: true,
        labor_types: [],
      }
      console.log(item.labor_types)
      this.current_items.push(item);
    },
    deleteItem(item){
      this.$http.delete('/'+this.singular + '/' + item.id);
      this.items = this.items.filter(i => i.id !== item.id);
      this.current_items = this.current_items.filter(i => i.id !== item.id);
    },
    changeLaborType(){
      localStorage.setItem('edit_labor_list-labor_type_id', this.labor_type_id)
      this.default_key = 'default_' + this.singular + '_id-labor_type_id-' + this.labor_type_id
      this.default_item = this.settings[this.default_key];
      const items = []
      for(var i = 0; i < this.items.length; i++){
        items.push(JSON.parse(JSON.stringify(this.items[i])))
        const current_labor_type = items[i].labor_types.find(t => (t.id == this.labor_type_id));
          if(current_labor_type){
            items[i].current_labor_type = true;
            items[i].sort_order = current_labor_type.pivot.sort_order;
          }
          else{
            items[i].current_labor_type = false;
            items[i].sort_order = null;
          }
      }
      this.current_items = items.sort((a, b) => {
        if(a.sort_order == b.sort_order){
          return a.name > b.name
        }
        if(!a.sort_order){
          return 1
        }
        if(!b.sort_order){
          return -1
        }
        return a.sort_order > b.sort_order ? 1 : -1
      })
    }
  },
  computed: {
    singular(){
        if(this.resource.substr(this.resource.length-3) == 'ies'){
          return this.resource.substr(1,this.resource.length-4) + 'y'; 
        }
        else{
          if(this.resource.substr(this.resource.length-3) == 'ses'){
            return this.resource.substr(1,this.resource.length-3);
          }
          else{
            return this.resource.substr(1,this.resource.length-2);
          }
        }
    },
    title(){
      var title = this.resource.replace(/_/, ' ');
      title = title.replace(/\//, '');
      title = title.toLowerCase()
        .split(' ')
        .map((s) => s.charAt(0).toUpperCase() + s.substring(1))
        .join(' ');
      return title
    },
  },
  watch:{
    $route (){
        this.load()
    }
} 
}
</script>