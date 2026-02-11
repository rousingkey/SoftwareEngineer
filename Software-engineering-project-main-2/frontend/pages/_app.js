import "katex/dist/katex.min.css";

function MyApp({ Component, pageProps }) {
  // if a page has a custom getLayout, use it
  const getLayout = Component.getLayout || ((page) => page);
  return getLayout(<Component {...pageProps} />);
}

export default MyApp;



