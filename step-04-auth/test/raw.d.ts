// Lets the tests import the SQL migration as text.
declare module "*?raw" {
	const text: string;
	export default text;
}
