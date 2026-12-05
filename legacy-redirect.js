export default {
  async fetch(request) {
    const destination = new URL(request.url);
    destination.hostname = "matrix.mohammedsamianwer.workers.dev";
    return Response.redirect(destination.toString(), 301);
  }
};
