import axios from 'axios';

const API_URL = '/api';

var daxios = axios.create({
  baseURL: API_URL,
  headers: {
    'Content-Type': 'application/json'
  }
})

daxios.interceptors.response.use(
  (response) => {
    return response;
  },
  (error) => {
    // No response: the request was aborted (e.g. by leaving the page) or never
    // reached the server. Reading error.response.status threw here.
    if (!error.response) {
      return Promise.reject(error);
    }
    switch (error.response.status) {
      case 401 :
        if(error.response.data.error){
          alert(error.response.data.error);
        }
        else{
          window.location='/';
          return 200;
        }
        break;
      case 422 :
        if (error.response.data instanceof Blob) {
          // Documents are requested as blobs (mixins/ApiDocuments.js), where
          // responseText can't be read; the validation message is in the blob.
          error.response.data.text().then(text => alert(text));
        } else {
          alert(error.response.request.responseText);
        }
        break;
      default:
        alert(error.response.request.statusText);
      
    }
    return Promise.reject(error);
  });

daxios.interceptors.request.use(
  (config) => {
    config.headers.authorization = 'Bearer ' + localStorage.getItem('bearer_token');
    return config;
  }
);

export default daxios;
