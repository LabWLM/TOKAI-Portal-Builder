const {en}=require('./layout.cjs');
module.exports = id => en ? id : id === 'default' ? '標準版' : id === 'short' ? '短期戦版' : id;
