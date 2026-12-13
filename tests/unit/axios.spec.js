import daxios from '@/backend/vue-axios/axios.js';

const onError = daxios.interceptors.response.handlers[0].rejected;

describe('axios error interceptor', () => {
    it('rejects with the error when there is no response (aborted or network error)', async () => {
        const error = new Error('Network Error');
        window.alert = jest.fn();
        await expect(onError(error)).rejects.toBe(error);
        expect(window.alert).not.toHaveBeenCalled();
    });
    it('still alerts the status text for other errors', async () => {
        const error = { response: { status: 500, request: { statusText: 'Internal Server Error' } } };
        window.alert = jest.fn();
        await expect(onError(error)).rejects.toBe(error);
        expect(window.alert).toHaveBeenCalledWith('Internal Server Error');
    });
});
