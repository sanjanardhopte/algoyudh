let instance = null;

export const setIo = (io) => {
  instance = io;
};
export const getIo = () => instance;