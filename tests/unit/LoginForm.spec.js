import { shallowMount } from '@vue/test-utils';
import LoginForm from '@/components/LoginForm.vue';
jest.mock('vue-axios');

describe('LoginForm.vue', () => {
  it('renders', () => {
    const wrapper = shallowMount(LoginForm, {
        global: {
            mocks: {
                $http: {
                    get: () => {
                        return Promise.resolve({
                            data: { operating_company: { name: 'Tasca' } }
                        });
                    }
                },
                $store: { dispatch: jest.fn() },
                $router: { push: jest.fn() },
            }
        }
        });
    expect(wrapper.text()).toMatch('Please Sign In');
  });
});
