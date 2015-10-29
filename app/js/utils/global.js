/**
 * Created by jhoffsis on 7/10/15.
 */


var logLevel = 3;

function trace(msg, level) {
    level = level || 0;

    if(level < logLevel) {
        return;
    }

    try {
        console.log(msg);
    } catch(e) {
        // suppressed error
    }
}






